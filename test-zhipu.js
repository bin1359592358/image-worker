require('dotenv').config();
const OpenAI = require('openai');

async function testZhipuAPI() {
  console.log('正在测试智谱GLM-4 API...\n');
  console.log('API Key:', process.env.ZHIPU_API_KEY ? process.env.ZHIPU_API_KEY.substring(0, 15) + '...' : '未配置');
  console.log('Base URL:', process.env.ZHIPU_BASE_URL);

  try {
    const zhipu = new OpenAI({
      apiKey: process.env.ZHIPU_API_KEY,
      baseURL: process.env.ZHIPU_BASE_URL
    });

    const response = await zhipu.chat.completions.create({
      model: 'glm-4',
      messages: [
        { role: 'user', content: '你好，请用一句话介绍你自己。' }
      ],
      max_tokens: 100
    });

    console.log('\n✅ 智谱GLM-4 API 连接成功！\n');
    console.log('模型:', response.model);
    console.log('回复:', response.choices[0].message.content);
  } catch (error) {
    console.log('\n❌ 智谱GLM-4 API 连接失败！\n');
    console.log('错误信息:', error.message);
  }
}

testZhipuAPI();
