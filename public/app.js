const imageInput = document.getElementById('imageUpload');
const imagePreview = document.getElementById('imagePreview');
const uploadPlaceholder = document.getElementById('uploadPlaceholder');
const productName = document.getElementById('productName');
const imageType = document.getElementById('imageType');
const description = document.getElementById('description');
const startBtn = document.getElementById('startBtn');
const progressSection = document.getElementById('progressSection');
const resultSection = document.getElementById('resultSection');

let uploadedImagePath = null;
let currentTaskId = null;
let statusCheckInterval = null;

const uploadArea = document.getElementById('uploadArea');
uploadArea.addEventListener('click', () => {
  imageInput.click();
});

imageInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (file) {
    handleImageUpload(file);
  }
});

async function handleImageUpload(file) {
  const formData = new FormData();
  formData.append('image', file);

  try {
    const response = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    });
    const data = await response.json();
    
    if (data && data.success) {
      uploadedImagePath = data.imagePath;
      const reader = new FileReader();
      reader.onload = (e) => {
        imagePreview.src = e.target.result;
        imagePreview.hidden = false;
        uploadPlaceholder.hidden = true;
        validateForm();
      };
      reader.readAsDataURL(file);
    } else {
      alert('上传失败: ' + (data && data.error ? data.error : '未知错误'));
    }
  } catch (error) {
    alert('上传失败: ' + (error && error.message ? error.message : '未知错误'));
  }
}

productName.addEventListener('input', validateForm);
imageType.addEventListener('change', validateForm);

function validateForm() {
  const isValid = uploadedImagePath && productName.value.trim() && imageType.value;
  startBtn.disabled = !isValid;
}

startBtn.addEventListener('click', startWorkflow);

async function startWorkflow() {
  if (!uploadedImagePath || !productName.value.trim() || !imageType.value) {
    return;
  }

  startBtn.disabled = true;
  startBtn.innerHTML = '<span class="loading"></span> 处理中...';
  
  progressSection.hidden = false;
  resultSection.hidden = true;
  resetProgressSteps();

  try {
    const response = await fetch('/api/workflow/start', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        imagePath: uploadedImagePath,
        productName: productName.value.trim(),
        imageType: imageType.value,
        description: description.value.trim()
      })
    });

    const data = await response.json();
    
    if (data && data.success) {
      currentTaskId = data.taskId;
      startStatusCheck();
    } else {
      throw new Error((data && data.error) ? data.error : '启动工作流失败');
    }
  } catch (error) {
    alert('启动工作流失败: ' + (error && error.message ? error.message : '未知错误'));
    startBtn.disabled = false;
    startBtn.textContent = '开始生成';
  }
}

function startStatusCheck() {
  statusCheckInterval = setInterval(async () => {
    try {
      const response = await fetch(`/api/workflow/status/${currentTaskId}`);
      const data = await response.json();
      
      if (!data || typeof data !== 'object') {
        throw new Error('无效的状态响应');
      }
      
      updateProgressSteps(data.step || 0, data.status || 'unknown');
      
      if (data.status === 'completed') {
        clearInterval(statusCheckInterval);
        await showResults();
        startBtn.disabled = false;
        startBtn.textContent = '开始生成';
      } else if (data.status === 'failed') {
        clearInterval(statusCheckInterval);
        alert('处理失败: ' + (data.error ? data.error : '未知错误'));
        startBtn.disabled = false;
        startBtn.textContent = '开始生成';
      }
    } catch (error) {
      console.error('Status check error:', error);
      clearInterval(statusCheckInterval);
      alert('状态检查失败: ' + (error && error.message ? error.message : '未知错误'));
      startBtn.disabled = false;
      startBtn.textContent = '开始生成';
    }
  }, 2000);
}

function resetProgressSteps() {
  document.querySelectorAll('.progress-step').forEach(step => {
    step.classList.remove('active', 'completed');
  });
}

function updateProgressSteps(currentStep, status) {
  document.querySelectorAll('.progress-step').forEach(step => {
    const stepNum = parseInt(step.dataset.step);
    step.classList.remove('active', 'completed');
    
    if (stepNum < currentStep) {
      step.classList.add('completed');
    } else if (stepNum === currentStep && status === 'processing') {
      step.classList.add('active');
    }
  });
}

async function showResults() {
  try {
    const response = await fetch(`/api/workflow/result/${currentTaskId}`);
    const data = await response.json();
    
    resultSection.hidden = false;
    
    if (data && data.results) {
      if (data.results.productAnalysis) {
        document.getElementById('productResult').textContent = 
          JSON.stringify(data.results.productAnalysis, null, 2);
      }
      
      if (data.results.marketingAnalysis) {
        document.getElementById('marketingResult').textContent = 
          JSON.stringify(data.results.marketingAnalysis, null, 2);
      }
      
      if (data.results.designKeywords) {
        document.getElementById('keywordsResult').textContent = 
          JSON.stringify(data.results.designKeywords, null, 2);
      }
      
      if (data.results.generatedImage) {
        const imageContainer = document.getElementById('generatedImageContainer');
        if (data.results.generatedImage.success && data.results.generatedImage.image_url) {
          imageContainer.innerHTML = `<img src="${data.results.generatedImage.image_url}" alt="Generated Image">`;
        } else {
          const errorMsg = data.results.generatedImage.error ? data.results.generatedImage.error : '未知错误';
          const fallbackPrompt = data.results.generatedImage.fallback_prompt ? data.results.generatedImage.fallback_prompt : '无';
          imageContainer.innerHTML = `
            <div class="error-message">
              <p>图片生成失败: ${errorMsg}</p>
              <p>备用提示词: ${fallbackPrompt}</p>
            </div>
          `;
        }
      }
    }
    
    resultSection.scrollIntoView({ behavior: 'smooth' });
  } catch (error) {
    console.error('Show results error:', error);
  }
}

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    btn.classList.add('active');
    const tabId = btn.dataset.tab + 'Tab';
    document.getElementById(tabId).classList.add('active');
  });
});
