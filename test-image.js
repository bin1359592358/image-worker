require('dotenv').config();
const { generateImage } = require('./services/imageGenerator');

async function testImageGeneration() {
  console.log('测试步骤5 - 图片生成...\n');
  console.log('API Key:', process.env.JIMENG_API_KEY ? '已配置' : '未配置');
  console.log('Model:', process.env.JIMENG_MODEL);
  
  const mockDesignKeywords = {
    positive_prompt: 'A pair of minimalist home slippers in soft lavender color, seamless one-piece construction, placed on clean white marble floor, studio photography, 8K resolution',
    negative_prompt: 'low quality, blurry, distorted, watermark, text'
  };

  try {
    const result = await generateImage(mockDesignKeywords, '广告图', '家居拖鞋');
    
    console.log('\n========== 测试结果 ==========');
    console.log(JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('\n✅ 图片生成成功！');
      console.log('图片URL:', result.image_url);
    } else {
      console.log('\n❌ 图片生成失败！');
      console.log('错误:', result.error);
      console.log('提示:', result.note);
    }
  } catch (error) {
    console.error('测试异常:', error.message);
  }
}

testImageGeneration();
