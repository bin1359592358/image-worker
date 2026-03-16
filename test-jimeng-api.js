require('dotenv').config({ path: './.env' });
const { submitTask, queryTask } = require('./services/imageGenerator');

async function testJimengAPI() {
  console.log('测试即梦4.0 API...');
  console.log('VOLC_ACCESS_KEY:', process.env.VOLC_ACCESS_KEY);
  console.log('VOLC_SECRET_KEY:', process.env.VOLC_SECRET_KEY ? '已配置' : '未配置');
  
  try {
    // 测试任务提交
    console.log('\n1. 提交任务...');
    const submitResult = await submitTask('一只可爱的橙色小猫，在阳光明媚的花园里玩耍，高清摄影，专业构图');
    console.log('提交任务响应:', JSON.stringify(submitResult, null, 2));
    
    if (submitResult.code !== 10000) {
      console.error('提交任务失败:', submitResult.message);
      return;
    }
    
    const taskId = submitResult.data?.task_id;
    if (!taskId) {
      console.error('未获取到任务ID');
      return;
    }
    
    console.log('任务ID:', taskId);
    
    // 测试任务查询
    console.log('\n2. 查询任务状态...');
    let status = 'in_queue';
    let attempts = 0;
    const maxAttempts = 60;
    
    while (status !== 'done' && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      attempts++;
      
      const queryResult = await queryTask(taskId);
      console.log(`查询任务响应 (尝试 ${attempts}):`, JSON.stringify(queryResult, null, 2));
      
      status = queryResult.data?.status || 'unknown';
      console.log('任务状态:', status);
      
      if (queryResult.code !== 10000 && queryResult.code !== 50429) {
        console.error('查询任务失败:', queryResult.message);
        return;
      }
    }
    
    if (status !== 'done') {
      console.error('任务超时');
      return;
    }
    
    console.log('\n3. 任务完成！');
    console.log('测试成功！即梦4.0 API工作正常。');
    
  } catch (error) {
    console.error('测试失败:', error.message);
  }
}

testJimengAPI();
