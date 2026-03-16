require('dotenv').config({ path: './.env' });
const { generateImage } = require('./services/imageGenerator');

async function test() {
  console.log('测试即梦4.0 API...');
  console.log('VOLC_ACCESS_KEY:', process.env.VOLC_ACCESS_KEY);
  console.log('VOLC_SECRET_KEY:', process.env.VOLC_SECRET_KEY ? '已配置' : '未配置');
  
  const result = await generateImage({
    positive_prompt: '一只可爱的橙色小猫，在阳光明媚的花园里玩耍，高清摄影，专业构图'
  }, 'product', '测试产品');
  
  console.log('\n测试结果:');
  console.log(JSON.stringify(result, null, 2));
}

test().catch(console.error);
