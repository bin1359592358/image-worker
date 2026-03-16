require('dotenv').config();
const OpenAI = require('openai');

async function testAPI() {
  console.log('正在测试阿里云通义千问 API...\n');
  console.log('API Key:', process.env.OPENAI_API_KEY ? process.env.OPENAI_API_KEY.substring(0, 10) + '...' : '未配置');
  console.log('Base URL:', process.env.OPENAI_BASE_URL);

  try {
    const openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL
    });

    const response = await openai.chat.completions.create({
      model: 'qwen-turbo',
      messages: [
        { role: 'user', content: '你好，请用一句话介绍你自己。' }
      ],
      max_tokens: 100
    });

    console.log('\n✅ API 连接成功！\n');
    console.log('模型:', response.model);
    console.log('回复:', response.choices[0].message.content);
  } catch (error) {
    console.log('\n❌ API 连接失败！\n');
    console.log('错误信息:', error.message);
  }
}

testAPI();
