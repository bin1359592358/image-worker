require('dotenv').config();
const axios = require('axios');

async function testImageGeneration() {
  const API_KEY = process.env.JIMENG_API_KEY;
  
  console.log('========== 测试步骤5 - 即梦4.0图片生成 ==========\n');
  console.log('API Key:', API_KEY ? API_KEY.substring(0, 8) + '...' : '未配置');

  const testData = {
    model: 'doubao-seedream-4.0',
    prompt: '一双简约家居拖鞋，淡紫色，一体成型设计，放在白色大理石地板上，产品摄影，8K分辨率',
    size: '1024x1024',
    response_format: 'url',
    watermark: false
  };

  console.log('请求数据:', JSON.stringify(testData, null, 2));
  console.log('\n正在调用API...\n');

  try {
    const response = await axios({
      method: 'POST',
      url: 'https://ark.cn-beijing.volces.com/api/v3/images/generations',
      headers: {
        'Authorization': `Bearer ${API_KEY}`,
        'Content-Type': 'application/json'
      },
      data: testData,
      timeout: 120000
    });

    console.log('========== API响应 ==========');
    console.log(JSON.stringify(response.data, null, 2));
    
    const imageUrl = response.data?.data?.[0]?.url;
    
    if (imageUrl) {
      console.log('\n✅ 图片生成成功！');
      console.log('图片URL:', imageUrl);
    } else {
      console.log('\n⚠️ 未返回图片URL');
    }
  } catch (error) {
    console.log('\n❌ API调用失败！');
    console.log('状态码:', error.response?.status);
    console.log('错误详情:', JSON.stringify(error.response?.data, null, 2));
  }
}

testImageGeneration();
