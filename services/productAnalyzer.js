const fs = require('fs');
const OpenAI = require('openai');
const { extractAndParseJSON } = require('../utils/jsonParser');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1'
});

/**
 * 优化的产品分析服务
 * - 多维度深度分析
 * - 支持批量图片
 * - 更丰富的输出结构
 */
async function analyzeProduct(imagePath, productName, description, options = {}) {
  const {
    language = 'zh',
    detailLevel = 'detailed', // 'simple', 'detailed', 'premium'
    analysisAngles = [] // 自定义分析角度
  } = options;

  const imageBuffer = fs.readFileSync(imagePath);
  const base64Image = imageBuffer.toString('base64');
  const ext = imagePath.split('.').pop().toLowerCase();
  const mimeType = ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : ext === 'webp' ? 'image/webp' : 'image/jpeg';

  // 根据detailLevel调整分析深度
  const detailConfig = {
    simple: {
      maxTokens: 1000,
      dimensions: ['basic_info', 'appearance', 'target_audience']
    },
    detailed: {
      maxTokens: 2000,
      dimensions: ['basic_info', 'appearance', 'features', 'target_audience', 'usage_scenarios', 'quality', 'unique_selling']
    },
    premium: {
      maxTokens: 3000,
      dimensions: ['basic_info', 'appearance', 'features', 'highlights', 'details', 'target_audience', 'usage_scenarios', 'quality', 'unique_selling', 'market_position', 'competitor_diff', 'emotional_value']
    }
  };

  const config = detailConfig[detailLevel] || detailConfig.detailed;
  
  // 构建分析维度描述
  const dimensionDescriptions = {
    basic_info: '基本信息（名称、类别、品牌）',
    appearance: '外观特征（颜色、形状、尺寸、材质、设计风格）',
    features: '功能特点',
    highlights: '产品亮点',
    details: '细节描述',
    target_audience: '目标用户群体',
    usage_scenarios: '使用场景',
    quality: '质量评估',
    unique_selling: '独特卖点',
    market_position: '市场定位',
    competitor_diff: '竞品差异化',
    emotional_value: '情感价值'
  };

  const dimensions = analysisAngles.length > 0 ? analysisAngles : config.dimensions;
  const dimensionText = dimensions.map(d => `- ${dimensionDescriptions[d]}`).join('\n');

  const prompt = language === 'en' 
    ? `You are a professional product analysis expert. Analyze this product image thoroughly.

Product Name: ${productName}
${description ? `Description: ${description}` : ''}

Analyze the following dimensions:
${dimensionText}

Return JSON (no markdown, no explanation):
{
  "product_name": "string",
  "category": "string", 
  "brand_hint": "string (if visible)",
  "appearance": {
    "color": "string",
    "shape": "string",
    "size_estimate": "string",
    "material": "string",
    "design_style": "string",
    "finish": "string (matte/glossy/textured)",
    "complexity": "simple/medium/complex"
  },
  "features": ["string"],
  "highlights": ["string"],
  "details": ["string"],
  "target_audience": ["string"],
  "usage_scenarios": ["string"],
  "quality_assessment": "string",
  "unique_selling_points": ["string"],
  "market_position": "string",
  "competitor_differentiation": "string",
  "emotional_value": "string",
  "photography_style_recommendation": "string"
}`
    : `你是一位专业的产品分析专家。请仔细分析这张产品图片，提供全面详细的产品信息。

产品名称: ${productName}
${description ? `产品简介: ${description}` : ''}

请从以下维度进行分析:
${dimensionText}

重要：只返回JSON，不要包含任何其他文字、解释或markdown标记。确保JSON格式完全正确。

返回格式:
{
  "product_name": "产品名称",
  "category": "产品类别",
  "brand_hint": "品牌提示（如可见）",
  "appearance": {
    "color": "颜色描述",
    "shape": "形状描述",
    "size_estimate": "尺寸估计",
    "material": "材质判断",
    "design_style": "设计风格",
    "finish": "表面处理（哑光/亮光/纹理）",
    "complexity": "复杂程度（简单/中等/复杂）"
  },
  "features": ["功能特点1", "功能特点2"],
  "highlights": ["产品亮点1", "产品亮点2"],
  "details": ["细节描述1", "细节描述2"],
  "target_audience": ["目标用户群体1", "目标用户群体2"],
  "usage_scenarios": ["使用场景1", "使用场景2"],
  "quality_assessment": "质量评估",
  "unique_selling_points": ["独特卖点1", "独特卖点2"],
  "market_position": "市场定位",
  "competitor_differentiation": "竞品差异化",
  "emotional_value": "情感价值",
  "photography_style_recommendation": "摄影风格建议"
}`;

  try {
    const response = await openai.chat.completions.create({
      model: process.env.PRODUCT_ANALYSIS_MODEL || 'qwen-vl-max',
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Image}`
              }
            }
          ]
        }
      ],
      max_tokens: config.maxTokens
    });

    const content = response.choices[0].message.content;
    console.log('产品分析原始响应:', content.substring(0, 200) + '...');
    
    const result = extractAndParseJSON(content);
    
    // 添加元数据
    return {
      success: true,
      data: result,
      metadata: {
        model: process.env.PRODUCT_ANALYSIS_MODEL || 'qwen-vl-max',
        detailLevel,
        analyzedAt: new Date().toISOString(),
        language
      }
    };
  } catch (error) {
    console.error('产品分析失败:', error.message);
    return {
      success: false,
      error: error.message,
      metadata: {
        model: process.env.PRODUCT_ANALYSIS_MODEL || 'qwen-vl-max',
        detailLevel
      }
    };
  }
}

/**
 * 批量分析多张产品图片
 */
async function analyzeProducts(imagePaths, productNames = [], descriptions = []) {
  const results = await Promise.all(
    imagePaths.map(async (imagePath, index) => {
      const productName = productNames[index] || productNames[0] || '产品';
      const description = descriptions[index] || descriptions[0] || '';
      return analyzeProduct(imagePath, productName, description);
    })
  );
  
  return {
    success: results.every(r => r.success),
    results,
    summary: {
      total: imagePaths.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length
    }
  };
}

module.exports = { analyzeProduct, analyzeProducts };
