const OpenAI = require('openai');
const { extractAndParseJSON } = require('../utils/jsonParser');

const zhipu = new OpenAI({
  apiKey: process.env.ZHIPU_API_KEY,
  baseURL: process.env.ZHIPU_BASE_URL || 'https://open.bigmodel.cn/api/paas/v4'
});

/**
 * 优化的营销分析服务
 * - 支持多种营销目标
 * - 细分市场定位
 * - 竞品分析
 */
async function analyzeMarketing(productAnalysis, imageType, options = {}) {
  const {
    marketingGoal = 'general', // general, sales, brand, event, social
    targetPlatform = 'ecommerce',
    competitionAnalysis = false,
    language = 'zh'
  } = options;

  // 营销目标描述
  const goalDescriptions = {
    general: '一般性产品展示',
    sales: '促销转化为主，强调优惠和紧迫感',
    brand: '品牌建设为主，提升品牌认知度',
    event: '活动推广为主，营造活动氛围',
    social: '社交媒体传播为主，强调分享和互动'
  };

  // 平台特点
  const platformFeatures = {
    ecommerce: '淘宝、京东、拼多多 - 注重产品细节和转化元素',
    social: '小红书、抖音 - 注重生活方式和情感共鸣',
    official: '官网、品牌店 - 注重品质感和品牌调性',
    outdoor: '户外广告、地铁广告 - 注重视觉冲击和简洁信息'
  };

  const productData = typeof productAnalysis === 'string' 
    ? JSON.parse(productAnalysis) 
    : productAnalysis;

  const prompt = language === 'en'
    ? `You are a marketing expert. Based on the following product analysis, provide comprehensive marketing analysis.

Product Analysis:
${JSON.stringify(productData, null, 2)}

Image Type: ${imageType}
Marketing Goal: ${goalDescriptions[marketingGoal]}
Target Platform: ${platformFeatures[targetPlatform]}
${competitionAnalysis ? 'Include competitive analysis.' : ''}

Return JSON (no markdown, no explanation):
{
  "market_positioning": {
    "statement": "Market positioning statement",
    "value_proposition": "Core value proposition",
    "price_position": "Price positioning (budget/mid-range/premium)"
  },
  "target_audience": {
    "primary": ["Primary audience 1", "Primary audience 2"],
    "secondary": ["Secondary audience 1"],
    "demographics": "Age, gender, income range",
    "psychographics": "Interests, values, lifestyle"
  },
  "selling_points": ["Point 1", "Point 2", "Point 3"],
  "pain_points": ["Pain point 1", "Pain point 2"],
  "advantages": ["Advantage 1", "Advantage 2"],
  "key_messages": ["Message 1", "Message 2"],
  "call_to_action": "Recommended CTA",
  "channels": ["Channel 1", "Channel 2"],
  "timing_recommendations": "Best timing for posting",
  "competitor_analysis": ${competitionAnalysis ? `{
    "direct_competitors": ["Competitor 1"],
    "differentiation": "How to stand out",
    "weaknesses_to_exploit": ["Weakness 1"]
  }` : 'null'},
  "content_tone": "Recommended content tone",
  "visual_style": "Recommended visual style"
}`
    : `你是市场营销专家。基于以下产品分析，为${imageType}提供全面的市场营销分析。

产品分析:
${JSON.stringify(productData, null, 2)}

图片类型: ${imageType}
营销目标: ${goalDescriptions[marketingGoal]}
目标平台: ${platformFeatures[targetPlatform]}
${competitionAnalysis ? '请包含竞品分析。' : ''}

请返回简洁的JSON（不要markdown标记，不要解释文字）:
{
  "market_positioning": {
    "statement": "市场定位语句",
    "value_proposition": "核心价值主张",
    "price_position": "价格定位（低端/中端/高端）"
  },
  "target_audience": {
    "primary": ["主要目标用户1", "主要目标用户2"],
    "secondary": ["次要目标用户1"],
    "demographics": "年龄、性别、收入范围",
    "psychographics": "兴趣、价值观、生活方式"
  },
  "selling_points": ["卖点1", "卖点2", "卖点3"],
  "pain_points": ["痛点1", "痛点2"],
  "advantages": ["优势1", "优势2"],
  "key_messages": ["核心信息1", "核心信息2"],
  "call_to_action": "推荐行动号召",
  "channels": ["推广渠道1", "推广渠道2"],
  "timing_recommendations": "最佳发布时间建议",
  "competitor_analysis": ${competitionAnalysis ? `{
    "direct_competitors": ["直接竞品1"],
    "differentiation": "差异化策略",
    "weaknesses_to_exploit": ["可利用的弱点1"]
  }` : 'null'},
  "content_tone": "建议的内容调性",
  "visual_style": "建议的视觉风格"
}

规则：只返回纯JSON，不要任何标记，确保格式正确。`;

  try {
    const response = await zhipu.chat.completions.create({
      model: process.env.MARKETING_MODEL || 'glm-4',
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      max_tokens: 2500
    });

    const content = response.choices[0].message.content;
    console.log('市场分析原始响应:', content);
    
    const result = extractAndParseJSON(content);
    
    return {
      success: true,
      data: result,
      metadata: {
        model: process.env.MARKETING_MODEL || 'glm-4',
        marketingGoal,
        targetPlatform,
        imageType,
        analyzedAt: new Date().toISOString()
      }
    };
  } catch (error) {
    console.error('营销分析失败:', error.message);
    return {
      success: false,
      error: error.message,
      metadata: {
        marketingGoal,
        targetPlatform,
        imageType
      }
    };
  }
}

/**
 * 批量营销分析
 */
async function analyzeMarketingBatch(productAnalyses, imageTypes, options = {}) {
  const results = await Promise.all(
    productAnalyses.map((analysis, index) => {
      const imageType = Array.isArray(imageTypes) ? imageTypes[index] : imageTypes;
      return analyzeMarketing(analysis, imageType || '广告图', options);
    })
  );
  
  return {
    success: results.every(r => r.success),
    results,
    summary: {
      total: productAnalyses.length,
      successful: results.filter(r => r.success).length
    }
  };
}

module.exports = { analyzeMarketing, analyzeMarketingBatch };
