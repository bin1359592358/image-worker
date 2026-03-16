require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const HttpsProxyAgent = require('https-proxy-agent');

async function testGeminiAPI() {
  console.log('正在测试 Gemini API...\n');
  console.log('API Key:', process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.substring(0, 10) + '...' : '未配置');

  const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
  if (proxyUrl) {
    console.log('使用代理:', proxyUrl);
  } else {
    console.log('未配置代理，直接连接...');
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const result = await model.generateContent('你好，请用一句话介绍你自己。');
    const response = await result.response;
    const text = response.text();
    
    console.log('\n✅ Gemini API 连接成功！\n');
    console.log('模型回复:', text);
  } catch (error) {
    console.log('\n❌ Gemini API 连接失败！\n');
    console.log('错误信息:', error.message);
    console.log('\n提示: 如果在中国大陆，可能需要配置代理 (HTTPS_PROXY 环境变量)');
  }
}

testGeminiAPI();
