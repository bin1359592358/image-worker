# Image Generation Workflow

基于AI的产品广告图生成系统

## 功能特性

- 产品图片上传与分析
- AI营销分析
- 智能关键词生成
- AI图像生成
- 支持多种图片类型：广告图、海报图、宣发图

## 技术栈

- Node.js + Express
- AI服务集成（Gemini、Zhipu、Jimeng）
- 火山引擎OpenAPI

## 项目结构

```
├── controllers/
│   └── workflowController.js    # 工作流控制器
├── services/
│   ├── imageGenerator.js          # 图像生成服务
│   ├── keywordGenerator.js        # 关键词生成服务
│   ├── marketingAnalyzer.js       # 营销分析服务
│   └── productAnalyzer.js         # 产品分析服务
├── public/
│   ├── app.js                     # 前端应用
│   ├── index.html                 # 主页
│   └── styles.css                 # 样式文件
├── utils/
│   └── jsonParser.js             # JSON解析工具
├── server.js                      # 服务器入口
└── package.json                   # 项目配置
```

## API接口

### 上传图片
```
POST /api/upload
Content-Type: multipart/form-data
Body: image (文件)
```

### 启动工作流
```
POST /api/workflow/start
Content-Type: application/json
Body: {
  "imagePath": "图片路径",
  "productName": "产品名称",
  "imageType": "广告图/海报图/宣发图",
  "description": "产品描述"
}
```

### 获取任务状态
```
GET /api/workflow/status/:taskId
```

### 获取任务结果
```
GET /api/workflow/result/:taskId
```

## 启动方式

```bash
# 安装依赖
npm install

# 启动服务
npm start

# 开发模式
npm run dev
```

## 配置说明

复制 `.env.example` 为 `.env` 并配置相关API密钥。

## 工作流程

1. 上传产品图片
2. AI分析产品特征
3. 生成营销分析报告
4. 智能生成设计关键词
5. AI生成最终广告图
