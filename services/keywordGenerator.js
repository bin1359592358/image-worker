const OpenAI = require('openai');
const { extractAndParseJSON } = require('../utils/jsonParser');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
});

/**
 * 设计风格库 - 可扩展
 */
const STYLE_LIBRARY = {
  // 摄影风格
  photography: {
    'product_shot': {
      name: '产品特写',
      description: '专业产品摄影，清晰展示产品细节，柔和均匀的布光',
      positive_template: 'Professional product photography, {product_name}, {features}, clean background, studio lighting, high detail, commercial advertising style, 4k resolution',
      negative_template: 'low quality, blurry, distorted, ugly, deformed, bad anatomy, watermark, text'
    },
    'lifestyle': {
      name: '生活方式',
      description: '融入生活场景，展示产品在实际使用中的状态',
      positive_template: 'Lifestyle product photography, {product_name}, in real-life setting, warm and inviting atmosphere, natural lighting, authentic moment, magazine editorial style',
      negative_template: 'low quality, blurry, stock photo, artificial, staged, watermark, text'
    },
    'hero_shot': {
      name: '英雄单品',
      description: '突出产品主体，戏剧性布光，营造高端感',
      positive_template: 'Hero product shot, {product_name} as main subject, dramatic lighting, cinematic composition, bold and impactful, high-end advertising style, dark background with spotlight',
      negative_template: 'low quality, blurry, cluttered background, multiple products, amateur, watermark'
    },
    'flat_lay': {
      name: '平铺展示',
      description: '俯视角度，整齐排列，适合配饰、文具等',
      positive_template: 'Flat lay composition, {product_name}, top-down view, neatly arranged, clean background, creative arrangement, Instagram style, professional product photography',
      negative_template: 'low quality, blurry, messy, uneven, tilted, watermark, text'
    }
  },
  
  // 设计风格
  design: {
    'minimalist': {
      name: '极简主义',
      description: '大量留白，简洁线条，强调产品本身',
      positive_template: 'Minimalist design, {product_name}, clean white background, ample white space, simple composition, modern and elegant, typography-focused, Apple-like minimal aesthetic',
      negative_template: 'cluttered, busy, complex, colorful background, decorative elements, watermark'
    },
    'luxury': {
      name: '奢侈高端',
      description: '高端大气，金银色调，适合高端产品',
      positive_template: 'Luxury brand aesthetic, {product_name}, premium feel, gold and black color scheme, elegant and sophisticated, high-end magazine editorial, expensive looking, minimalist with elegant accents',
      negative_template: 'cheap, low quality, plain, simple background, discount, bargain'
    },
    'vintage': {
      name: '复古怀旧',
      description: '复古色调，怀旧氛围，适合文创、服饰',
      positive_template: 'Vintage aesthetic, {product_name}, retro style, warm sepia tones, nostalgic mood, classic and timeless, film photography look, aged texture',
      negative_template: 'modern, digital, clean, futuristic, neon, watermark'
    },
    'colorful': {
      name: '活力彩色',
      description: '鲜艳色彩活泼氛围，适合年轻品牌',
      positive_template: 'Vibrant and colorful, {product_name}, bright and energetic, pop art style, bold colors, playful and fun, youth brand aesthetic, dynamic composition',
      negative_template: 'dull, grey, muted colors, boring, conservative, watermark'
    },
    'nordic': {
      name: '北欧风格',
      description: '清新自然，柔和色调，适合家居、服饰',
      positive_template: 'Nordic Scandinavian style, {product_name}, natural and organic, soft pastel colors, clean and simple, natural light, cozy and inviting, IKEA aesthetic',
      negative_template: 'dark, cluttered, ornate, traditional, heavy, watermark'
    },
    'tech': {
      name: '科技感',
      description: '蓝色调未来感，适合数码产品',
      positive_template: 'Tech product photography, {product_name}, futuristic and sleek, blue and cyan accents, LED lighting, clean and modern, technology brand aesthetic, premium device look',
      negative_template: 'warm, vintage, rustic, analog, cheap looking, watermark'
    },
    'natural': {
      name: '自然清新',
      description: '自然元素，清新色调，适合食品、护肤品',
      positive_template: 'Natural product photography, {product_name}, organic and fresh, nature elements, soft natural light, eco-friendly vibe, clean and pure, botanical style',
      negative_template: 'artificial, synthetic, dark, industrial, cluttered, watermark'
    },
    'street': {
      name: '街头潮流',
      description: '潮流街头元素，适合潮流品牌',
      positive_template: 'Streetwear brand style, {product_name}, urban street environment, graffiti background, bold and edgy, hip-hop aesthetic, youth culture, dynamic pose',
      negative_template: 'elegant, formal, classic, vintage, soft, watermark'
    }
  },
  
  // 场景风格
  scene: {
    'studio': {
      name: '影棚拍摄',
      description: '专业影棚环境，标准化布光',
      positive_template: 'Professional studio photography, {product_name}, cyclorama background, professional lighting setup, commercial product shot, clean and professional',
      negative_template: 'outdoor, natural setting, messy background, amateur'
    },
    'outdoor': {
      name: '户外场景',
      description: '真实户外环境，生活化场景',
      positive_template: 'Outdoor product shot, {product_name}, natural outdoor setting, real environment, lifestyle context, golden hour lighting, authentic and natural',
      negative_template: 'studio, artificial, white background, indoor, fake'
    },
    'room': {
      name: '室内场景',
      description: '家居环境，温馨舒适',
      positive_template: 'Indoor home setting, {product_name}, cozy interior, living space context, warm lighting, home lifestyle, authentic domestic scene',
      negative_template: 'outdoor, studio, industrial, sterile, empty'
    }
  }
};

/**
 * 风格选择器 - 根据产品类型自动推荐风格
 */
function recommendStyles(category, targetAudience) {
  const categoryStyles = {
    '数码电子产品': ['tech', 'minimalist', 'hero_shot'],
    '服装配饰': ['lifestyle', 'street', 'minimalist'],
    '美妆护肤': ['natural', 'minimalist', 'luxury'],
    '食品饮料': ['natural', 'colorful', 'lifestyle'],
    '家居用品': ['nordic', 'natural', 'room'],
    '珠宝首饰': ['luxury', 'hero_shot', 'minimalist'],
    '文具办公': ['minimalist', 'flat_lay', 'nordic'],
    '运动户外': ['lifestyle', 'outdoor', 'street']
  };
  
  const audienceStyles = {
    '年轻人': ['colorful', 'street', 'lifestyle'],
    '白领': ['minimalist', 'nordic', 'tech'],
    '家庭': ['natural', 'nordic', 'room'],
    '高端': ['luxury', 'hero_shot'],
    '儿童': ['colorful', 'vintage']
  };
  
  const finalCategory = category || 'general';
  const audience = targetAudience?.[0] || 'general';
  
  // 查找匹配的风格
  let recommended = [];
  for (const [key, styles] of Object.entries(categoryStyles)) {
    if (finalCategory.includes(key.replace(/[^\u4e00-\u9fa5]/g, ''))) {
      recommended = styles;
      break;
    }
  }
  if (recommended.length === 0) {
    recommended = ['product_shot', 'minimalist'];
  }
  
  return recommended;
}

/**
 * 生成设计关键词 - 增强版
 */
async function generateKeywords(marketingAnalysis, imageType, options = {}) {
  const {
    style = 'auto', // 指定风格或 'auto' 自动推荐
    multipleStyles = false, // 是否生成多种风格
    language = 'zh',
    includeComposition = true, // 包含构图建议
    includeLighting = true // 包含光线建议
  } = options;

  const typeDesc = {
    '广告图': '产品展示，视觉冲击，电商详情页',
    '海报图': '品牌形象，氛围营造，线下宣传',
    '宣发图': '信息传达，活动推广，社交媒体',
    '主图': '淘宝/京东主图，简单直接，高点击率',
    '详情页': '详情页横幅，场景化展示',
    '短视频封面': '视频封面，醒目抓眼球',
    '朋友圈': '微信朋友圈，精致生活感',
    '小红书': '小红书笔记，氛围感强',
    '抖音': '抖音短视频，视觉冲击强'
  };

  const marketingData = typeof marketingAnalysis === 'string'
    ? JSON.parse(marketingAnalysis)
    : marketingAnalysis;
  
  // 获取风格列表
  let stylesToGenerate = [];
  if (style === 'auto') {
    const category = marketingData.category || '';
    const audience = marketingData.target_audience || marketingData.target_audience?.primary || [];
    stylesToGenerate = recommendStyles(category, audience);
  } else if (multipleStyles) {
    // 生成所有风格
    stylesToGenerate = Object.keys(STYLE_LIBRARY.photography).concat(
      Object.keys(STYLE_LIBRARY.design)
    );
  } else {
    stylesToGenerate = [style];
  }

  // 限制生成数量
  if (stylesToGenerate.length > 4) {
    stylesToGenerate = stylesToGenerate.slice(0, 4);
  }

  const prompt = language === 'en'
    ? `You are an advertising design expert. Based on the market analysis, generate design keywords for multiple styles.

Market Analysis: ${JSON.stringify(marketingData, null, 2)}
Image Type: ${imageType} - ${typeDesc[imageType] || ''}

Styles to generate: ${stylesToGenerate.join(', ')}

Return JSON array (one object per style, no markdown):
[{
  "style_id": "style_key",
  "style_name": "风格名称",
  "theme": "设计主题",
  "style": "设计风格描述",
  "colors": ["主色", "辅色", "点缀色"],
  "mood": "整体氛围",
  "headline": "主标题（可选）",
  "tagline": "标语（可选）",
  "composition": ${includeComposition ? '"构图建议"' : 'null'},
  "lighting": ${includeLighting ? '"光线建议"' : 'null'},
  "positive_prompt": "Detailed English AI image generation prompt, include product, background, lighting, mood, style details",
  "negative_prompt": "English negative prompt"
}]`
    : `你是广告设计专家。基于市场分析，为不同风格生成设计关键词。

市场分析: ${JSON.stringify(marketingData, null, 2)}
图片类型: ${imageType} - ${typeDesc[imageType] || ''}

要生成的风格: ${stylesToGenerate.join(', ')}

返回JSON数组（每种风格一个对象，不要markdown标记）:
[{
  "style_id": "风格键名",
  "style_name": "风格名称",
  "theme": "设计主题",
  "style": "设计风格描述",
  "colors": ["主色", "辅色", "点缀色"],
  "mood": "整体氛围",
  "headline": "主标题（如有）",
  "tagline": "标语（如有）",
  "composition": ${includeComposition ? '"构图建议"' : 'null'},
  "lighting": ${includeLighting ? '"光线建议"' : 'null'},
  "positive_prompt": "英文AI绘图详细提示词，包含产品、背景、光线、氛围、风格等细节",
  "negative_prompt": "英文负面提示词"
}]`;

  try {
    const response = await openai.chat.completions.create({
      model: process.env.KEYWORD_MODEL || 'qwen-plus',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 3000
    });

    const content = response.choices[0].message.content;
    console.log('关键词生成原始响应:', content.substring(0, 200) + '...');
    
    let results = extractAndParseJSON(content);
    
    // 确保返回数组
    if (!Array.isArray(results)) {
      results = [results];
    }
    
    // 补充风格库中的默认提示词（如果AI没有生成）
    results = results.map((result, index) => {
      const styleId = result.style_id || stylesToGenerate[index];
      let defaultPrompt = null;
      
      // 尝试从风格库获取默认提示词
      for (const category of Object.values(STYLE_LIBRARY)) {
        if (category[styleId]) {
          defaultPrompt = category[styleId];
          break;
        }
      }
      
      if (!result.positive_prompt && defaultPrompt) {
        result.positive_prompt = defaultPrompt.positive_template
          .replace('{product_name}', marketingData.product_name || 'product');
      }
      if (!result.negative_prompt && defaultPrompt) {
        result.negative_prompt = defaultPrompt.negative_template;
      }
      
      return {
        ...result,
        style_id: styleId,
        style_name: result.style_name || defaultPrompt?.name || styleId
      };
    });
    
    return {
      success: true,
      data: results,
      metadata: {
        model: process.env.KEYWORD_MODEL || 'qwen-plus',
        imageType,
        styles: stylesToGenerate,
        generatedAt: new Date().toISOString()
      }
    };
  } catch (error) {
    console.error('关键词生成失败:', error.message);
    return {
      success: false,
      error: error.message,
      metadata: {
        imageType,
        styles: stylesToGenerate
      }
    };
  }
}

/**
 * 获取可用风格列表
 */
function getAvailableStyles() {
  const styles = [];
  for (const [category, categoryStyles] of Object.entries(STYLE_LIBRARY)) {
    for (const [key, style] of Object.entries(categoryStyles)) {
      styles.push({
        id: key,
        category: category,
        name: style.name,
        description: style.description
      });
    }
  }
  return styles;
}

/**
 * 根据风格ID获取提示词模板
 */
function getStylePrompt(styleId, productName) {
  for (const categoryStyles of Object.values(STYLE_LIBRARY)) {
    if (categoryStyles[styleId]) {
      const style = categoryStyles[styleId];
      return {
        positive: style.positive_template.replace('{product_name}', productName),
        negative: style.negative_template,
        name: style.name,
        description: style.description
      };
    }
  }
  return null;
}

module.exports = { 
  generateKeywords, 
  getAvailableStyles, 
  getStylePrompt,
  STYLE_LIBRARY,
  recommendStyles
};
