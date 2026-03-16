const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { analyzeProduct } = require('../services/productAnalyzer');
const { analyzeMarketing } = require('../services/marketingAnalyzer');
const { generateKeywords } = require('../services/keywordGenerator');
const { generateImage } = require('../services/imageGenerator');

const tasks = new Map();

const uploadDir = path.join(__dirname, '../uploads');
const outputDir = path.join(__dirname, '../output');

exports.uploadImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: '请上传图片' });
    }
    res.json({
      success: true,
      imagePath: req.file.filename,
      message: '图片上传成功'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.startWorkflow = async (req, res) => {
  try {
    const { imagePath, productName, imageType, description } = req.body;

    if (!imagePath || !productName || !imageType) {
      return res.status(400).json({ error: '缺少必填字段: imagePath, productName, imageType' });
    }

    const validTypes = ['广告图', '海报图', '宣发图'];
    if (!validTypes.includes(imageType)) {
      return res.status(400).json({ error: 'imageType 必须是: 广告图, 海报图, 宣发图' });
    }

    const taskId = crypto.randomUUID();
    const task = {
      id: taskId,
      status: 'pending',
      step: 0,
      input: { imagePath, productName, imageType, description },
      results: {}
    };
    tasks.set(taskId, task);

    processWorkflow(taskId).catch(err => {
      const t = tasks.get(taskId);
      if (t) {
        t.status = 'failed';
        t.error = err.message;
      }
    });

    res.json({ success: true, taskId, message: '工作流已启动' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

async function processWorkflow(taskId) {
  const task = tasks.get(taskId);
  if (!task) return;

  const { imagePath, productName, imageType, description } = task.input;
  const fullPath = path.join(uploadDir, imagePath);

  task.status = 'processing';
  task.step = 1;
  tasks.set(taskId, task);

  const productAnalysis = await analyzeProduct(fullPath, productName, description);
  task.results.productAnalysis = productAnalysis;
  saveJson(taskId, 'step1_product_analysis.json', productAnalysis);
  task.step = 2;
  tasks.set(taskId, task);

  const marketingAnalysis = await analyzeMarketing(productAnalysis, imageType);
  task.results.marketingAnalysis = marketingAnalysis;
  saveJson(taskId, 'step2_marketing_analysis.json', marketingAnalysis);
  task.step = 3;
  tasks.set(taskId, task);

  let designKeywords = await generateKeywords(marketingAnalysis, imageType);
  if (!designKeywords.success) {
    console.warn('关键词生成失败，使用默认关键词');
    designKeywords = {
      success: true,
      positive_prompt: `Professional product photography, ${productName}, high quality, commercial advertising, studio lighting, clean background, 4k, detailed`
    };
  }
  task.results.designKeywords = designKeywords;
  saveJson(taskId, 'step3_design_keywords.json', designKeywords);
  task.step = 4;
  tasks.set(taskId, task);

  const generatedImage = await generateImage(designKeywords, imageType, productName);
  task.results.generatedImage = generatedImage;
  saveJson(taskId, 'step4_generated_image.json', generatedImage);

  task.status = 'completed';
  task.step = 5;
  tasks.set(taskId, task);
}

function saveJson(taskId, filename, data) {
  const taskDir = path.join(outputDir, taskId);
  if (!fs.existsSync(taskDir)) fs.mkdirSync(taskDir, { recursive: true });
  fs.writeFileSync(path.join(taskDir, filename), JSON.stringify(data, null, 2), 'utf-8');
}

exports.getStatus = (req, res) => {
  const { taskId } = req.params;
  const task = tasks.get(taskId);
  if (!task) {
    return res.status(404).json({ error: '任务不存在' });
  }
  res.json({
    taskId: task.id,
    status: task.status,
    step: task.step,
    error: task.error || null
  });
};

exports.getResult = (req, res) => {
  const { taskId } = req.params;
  const task = tasks.get(taskId);
  if (!task) {
    return res.status(404).json({ error: '任务不存在' });
  }
  res.json({
    taskId: task.id,
    status: task.status,
    input: task.input,
    results: task.results
  });
};
