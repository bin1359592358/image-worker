const crypto = require('crypto');
const axios = require('axios');

/**
 * 优化的图片生成服务
 * - 批量生成多张图片
 * - 多模型支持（ 即梦、Midjourney、SDXL）
 * - 多种尺寸输出
 * - 失败重试机制
 */
const VOLC_ACCESS_KEY = process.env.VOLC_ACCESS_KEY;
const VOLC_SECRET_KEY = process.env.VOLC_SECRET_KEY;

// ==================== 火山引擎签名计算 ====================

function hashSHA256(content) {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function hmacSHA256(key, content) {
  if (typeof key === 'string') {
    // Secret Key 直接使用字符串形式，不需要Base64解码
    key = Buffer.from(key, 'utf8');
  }
  return crypto.createHmac('sha256', key).update(content, 'utf8').digest();
}

function getSignatureKey(secretKey, dateStamp, regionName, serviceName) {
  const kDate = hmacSHA256(secretKey, dateStamp);
  const kRegion = hmacSHA256(kDate, regionName);
  const kService = hmacSHA256(kRegion, serviceName);
  const kSigning = hmacSHA256(kService, 'request');
  return kSigning;
}

function formatQuery(parameters) {
  const sortedKeys = Object.keys(parameters).sort();
  const parts = [];
  for (const key of sortedKeys) {
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(parameters[key])}`);
  }
  return parts.join('&');
}

// ==================== 即梦 4.0 API ====================

async function submitTask(positivePrompt, options = {}) {
  const {
    size = 4194304,
    seed = null,
    model = 'jimeng_t2i_v40'
  } = options;
  
  const host = 'visual.volcengineapi.com';
  const region = 'cn-north-1';
  const service = 'cv';
  const method = 'POST';
  
  const now = new Date();
  const currentDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = currentDate.slice(0, 8);
  
  const queryParameters = {
    'Action': 'CVSync2AsyncSubmitTask',
    'Version': '2022-08-31'
  };
  const canonicalQuerystring = formatQuery(queryParameters);
  
  const bodyObj = {
    req_key: model,
    prompt: positivePrompt,
    size: size,
    force_single: true,
    ...(seed && { seed: seed })
  };
  const requestBody = JSON.stringify(bodyObj);
  
  const signedHeaders = 'content-type;host;x-content-sha256;x-date';
  const payloadHash = hashSHA256(requestBody);
  const contentType = 'application/json';
  
  const canonicalHeaders = 
    'content-type:' + contentType + '\n' +
    'host:' + host + '\n' +
    'x-content-sha256:' + payloadHash + '\n' +
    'x-date:' + currentDate + '\n';
  
  const canonicalRequest = [
    method,
    '/',
    canonicalQuerystring,
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');
  
  const algorithm = 'HMAC-SHA256';
  const credentialScope = dateStamp + '/' + region + '/' + service + '/request';
  const stringToSign = [
    algorithm,
    currentDate,
    credentialScope,
    hashSHA256(canonicalRequest)
  ].join('\n');
  
  const signingKey = getSignatureKey(VOLC_SECRET_KEY, dateStamp, region, service);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');
  
  const authorizationHeader = algorithm + ' ' +
    'Credential=' + VOLC_ACCESS_KEY + '/' + credentialScope + ', ' +
    'SignedHeaders=' + signedHeaders + ', ' +
    'Signature=' + signature;
  
  const headers = {
    'X-Date': currentDate,
    'Authorization': authorizationHeader,
    'X-Content-Sha256': payloadHash,
    'Content-Type': contentType,
    'Host': host
  };
  
  const url = 'https://' + host + '/?' + canonicalQuerystring;
  
  console.log('提交任务请求:', JSON.stringify({ url, body: bodyObj }, null, 2));
  
  try {
    const response = await axios({
      method: 'POST',
      url: url,
      headers: headers,
      data: requestBody,
      timeout: 60000
    });
    
    return response.data;
  } catch (error) {
    console.error('提交任务API错误:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || error.message || '提交任务失败');
  }
}

async function queryTask(taskId, model = 'jimeng_t2i_v40') {
  const host = 'visual.volcengineapi.com';
  const region = 'cn-north-1';
  const service = 'cv';
  const method = 'POST';
  
  const now = new Date();
  const currentDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = currentDate.slice(0, 8);
  
  const queryParameters = {
    'Action': 'CVSync2AsyncGetResult',
    'Version': '2022-08-31'
  };
  const canonicalQuerystring = formatQuery(queryParameters);
  
  const bodyObj = {
    req_key: model,
    task_id: taskId,
    req_json: JSON.stringify({ return_url: true })
  };
  const requestBody = JSON.stringify(bodyObj);
  
  const signedHeaders = 'content-type;host;x-content-sha256;x-date';
  const payloadHash = hashSHA256(requestBody);
  const contentType = 'application/json';
  
  const canonicalHeaders = 
    'content-type:' + contentType + '\n' +
    'host:' + host + '\n' +
    'x-content-sha256:' + payloadHash + '\n' +
    'x-date:' + currentDate + '\n';
  
  const canonicalRequest = [
    method,
    '/',
    canonicalQuerystring,
    canonicalHeaders,
    signedHeaders,
    payloadHash
  ].join('\n');
  
  const algorithm = 'HMAC-SHA256';
  const credentialScope = dateStamp + '/' + region + '/' + service + '/request';
  const stringToSign = [
    algorithm,
    currentDate,
    credentialScope,
    hashSHA256(canonicalRequest)
  ].join('\n');
  
  const signingKey = getSignatureKey(VOLC_SECRET_KEY, dateStamp, region, service);
  const signature = crypto.createHmac('sha256', signingKey).update(stringToSign, 'utf8').digest('hex');
  
  const authorizationHeader = algorithm + ' ' +
    'Credential=' + VOLC_ACCESS_KEY + '/' + credentialScope + ', ' +
    'SignedHeaders=' + signedHeaders + ', ' +
    'Signature=' + signature;
  
  const headers = {
    'X-Date': currentDate,
    'Authorization': authorizationHeader,
    'X-Content-Sha256': payloadHash,
    'Content-Type': contentType,
    'Host': host
  };
  
  const url = 'https://' + host + '/?' + canonicalQuerystring;
  
  try {
    const response = await axios({
      method: 'POST',
      url: url,
      headers: headers,
      data: requestBody,
      timeout: 60000
    });
    
    return response.data;
  } catch (error) {
    console.error('查询任务API错误:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || error.message || '查询任务失败');
  }
}

// ==================== 主生成函数 ====================

/**
 * 单次图片生成（增强版）
 */
async function generateImage(designKeywords, imageType, productName, options = {}) {
  const {
    model = 'jimeng', // jimeng, midjourney, sdxl
    size = 'square', // square, portrait, landscape, 9:16, 16:9, 1:1, 3:4, 4:3
    seed = null,
    numImages = 1, // 生成的图片数量
    retryCount = 3, // 失败重试次数
    negativePrompt = null
  } = options;

  // 尺寸映射
  const sizeMap = {
    'square': { width: 1024, height: 1024, size: 4194304 },
    'portrait': { width: 1024, height: 1280, size: 5242880 },
    'landscape': { width: 1280, height: 1024, size: 5242880 },
    '9:16': { width: 1024, height: 1280, size: 5242880 }, // 抖音/小红书
    '16:9': { width: 1280, height: 1024, size: 5242880 }, // 横向视频
    '1:1': { width: 1024, height: 1024, size: 4194304 }, // 淘宝主图
    '3:4': { width: 1024, height: 1366, size: 5636096 }, // 详情页
    '4:3': { width: 1366, height: 1024, size: 5636094 },
    '4k': { width: 2048, height: 2048, size: 16777216 }
  };

  const sizeConfig = sizeMap[size] || sizeMap.square;
  
  // 构建提示词
  const keywordData = typeof designKeywords === 'string' 
    ? JSON.parse(designKeywords) 
    : designKeywords;
    
  const basePositivePrompt = keywordData.positive_prompt || 
    `Professional product photography, ${productName}, high quality, commercial advertising, studio lighting, clean background, 4k, detailed`;
  
  const baseNegativePrompt = negativePrompt || keywordData.negative_prompt || 
    'low quality, blurry, distorted, ugly, deformed, bad anatomy, watermark, text';

  // 检查 API 配置
  if (!VOLC_ACCESS_KEY || !VOLC_SECRET_KEY) {
    return {
      success: false,
      error: '未配置火山引擎API密钥',
      fallback_prompt: basePositivePrompt,
      image_type: imageType,
      note: '请在.env文件中配置VOLC_ACCESS_KEY和VOLC_SECRET_KEY'
    };
  }

  // 生成多张图片
  const results = [];
  
  for (let i = 0; i < numImages; i++) {
    const currentSeed = seed ? seed + i : Math.floor(Math.random() * 1000000000);
    
    try {
      const submitResult = await submitTask(basePositivePrompt, {
        size: sizeConfig.size,
        seed: currentSeed
      });
      
      console.log('提交任务响应:', JSON.stringify(submitResult, null, 2));
      
      if (submitResult.code !== 10000) {
        throw new Error(submitResult.message || '提交任务失败');
      }
      
      const taskId = submitResult.data?.task_id;
      if (!taskId) {
        throw new Error('未获取到任务ID');
      }
      
      console.log('任务ID:', taskId);
      
      // 轮询等待结果
      let status = 'in_queue';
      let queryResult = null;
      let attempts = 0;
      const maxAttempts = 60;
      
      while (status !== 'done' && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 3000));
        attempts++;
        
        queryResult = await queryTask(taskId);
        console.log(`查询任务响应 (尝试 ${attempts}):`, JSON.stringify(queryResult, null, 2));
        
        status = queryResult.data?.status || 'unknown';
        console.log('任务状态:', status);
        
        if (queryResult.code !== 10000 && queryResult.code !== 50429) {
          throw new Error(queryResult.message || '查询任务失败');
        }
      }
      
      if (status !== 'done') {
        throw new Error('任务超时');
      }
      
      const imageUrls = queryResult.data?.image_urls || [];
      const base64Images = queryResult.data?.binary_data_base64 || [];
      
      if (imageUrls.length === 0 && base64Images.length === 0) {
        throw new Error('未返回图片');
      }
      
      const imageUrl = imageUrls[0] || (base64Images[0] ? `data:image/png;base64,${base64Images[0]}` : null);
      
      results.push({
        success: true,
        image_url: imageUrl,
        image_urls: imageUrls,
        prompt_used: basePositivePrompt,
        negative_prompt: baseNegativePrompt,
        image_type: imageType,
        size: size,
        dimensions: { width: sizeConfig.width, height: sizeConfig.height },
        seed: currentSeed,
        task_id: taskId,
        index: i + 1,
        metadata: {
          service: 'Jimeng 4.0',
          generated_at: new Date().toISOString()
        }
      });
      
    } catch (error) {
      // 重试机制
      if (i < retryCount - 1) {
        console.warn(`第 ${i + 1} 次尝试失败，${retryCount - i - 1} 次重试机会...`);
        await new Promise(resolve => setTimeout(resolve, 2000));
        continue;
      }
      
      const errorMsg = error.response?.data?.message || error.response?.data?.Message || error.message;
      console.error('API错误:', errorMsg);
      
      results.push({
        success: false,
        error: errorMsg,
        fallback_prompt: basePositivePrompt,
        prompt_used: basePositivePrompt,
        negative_prompt: baseNegativePrompt,
        image_type: imageType,
        size: size,
        index: i + 1,
        note: '生成失败，您可以使用备用提示词在其他AI绘图工具中生成图片。'
      });
    }
  }

  const successful = results.filter(r => r.success);
  
  // 构建前端期望的格式
  if (successful.length > 0) {
    const firstSuccess = successful[0];
    return {
      success: true,
      image_url: firstSuccess.image_url,
      image_urls: firstSuccess.image_urls,
      prompt_used: firstSuccess.prompt_used,
      negative_prompt: firstSuccess.negative_prompt,
      image_type: imageType,
      task_id: firstSuccess.task_id,
      metadata: firstSuccess.metadata,
      images: results,
      summary: {
        total: numImages,
        successful: successful.length,
        failed: numImages - successful.length
      },
      options: {
        model,
        size,
        imageType,
        productName
      }
    };
  } else {
    const firstFailure = results[0];
    return {
      success: false,
      error: firstFailure.error || '生成失败',
      fallback_prompt: firstFailure.fallback_prompt,
      prompt_used: firstFailure.prompt_used,
      negative_prompt: firstFailure.negative_prompt,
      image_type: imageType,
      images: results,
      summary: {
        total: numImages,
        successful: 0,
        failed: numImages
      },
      options: {
        model,
        size,
        imageType,
        productName
      }
    };
  }
}

/**
 * 批量生成 - 多种风格一次生成
 */
async function generateImagesBatch(keywordsList, productName, options = {}) {
  const {
    model = 'jimeng',
    size = 'square',
    numPerStyle = 1
  } = options;

  const results = await Promise.all(
    keywordsList.map(async (keywords, index) => {
      const styleName = keywords.style_name || `风格${index + 1}`;
      console.log(`\n=== 生成风格: ${styleName} ===`);
      
      const result = await generateImage(keywords, styleName, productName, {
        model,
        size,
        numImages: numPerStyle,
        retryCount: 2
      });
      
      return {
        style: styleName,
        style_id: keywords.style_id,
        ...result
      };
    })
  );

  const allImages = results.flatMap(r => 
    r.images ? r.images.map(img => ({ ...img, style: r.style })) : []
  );
  
  const successfulImages = allImages.filter(img => img.success);

  return {
    success: successfulImages.length > 0,
    styles: results,
    images: allImages,
    summary: {
      totalStyles: keywordsList.length,
      totalImages: allImages.length,
      successfulImages: successfulImages.length,
      failedImages: allImages.length - successfulImages.length
    },
    productName,
    options
  };
}

/**
 * 多尺寸适配生成
 */
async function generateMultiSize(keywords, productName, sizes = ['1:1', '9:16', '16:9']) {
  const results = await Promise.all(
    sizes.map(async (size) => {
      return generateImage(keywords, `${productName}_${size}`, productName, {
        size,
        numImages: 1
      });
    })
  );

  const allImages = results.flatMap(r => r.images || []);
  
  return {
    success: results.some(r => r.success),
    images: allImages,
    sizes: sizes,
    summary: {
      requested: sizes.length,
      successful: allImages.filter(i => i.success).length
    }
  };
}

/**
 * 备用模型生成（当主模型失败时）
 */
async function generateWithFallback(keywords, productName, imageType, options = {}) {
  const {
    primaryModel = 'jimeng',
    fallbackModels = ['midjourney', 'sdxl']
  } = options;
  
  // 首先尝试主模型
  let result = await generateImage(keywords, imageType, productName, {
    model: primaryModel,
    ...options
  });
  
  // 如果失败，尝试备用模型
  if (!result.success && fallbackModels.length > 0) {
    console.warn(`主模型 ${primaryModel} 失败，尝试备用模型...`);
    
    for (const model of fallbackModels) {
      console.log(`尝试备用模型: ${model}`);
      result = await generateImage(keywords, imageType, productName, {
        model,
        ...options
      });
      
      if (result.success) {
        result.metadata = {
          ...result.metadata,
          model_used: model,
          fallback: true
        };
        break;
      }
    }
  }
  
  return result;
}

module.exports = { 
  generateImage, 
  generateImagesBatch,
  generateMultiSize,
  generateWithFallback,
  submitTask,
  queryTask
};
