// ========== 主题管理 ==========
const MODE_STORAGE_KEY = 'readmerank_mode';
const ACCENT_STORAGE_KEY = 'readmerank_accent';

function setMode(mode) {
  document.documentElement.setAttribute('data-mode', mode);
  localStorage.setItem(MODE_STORAGE_KEY, mode);
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-m') === mode);
  });
}

function setAccent(accent) {
  document.documentElement.setAttribute('data-accent', accent);
  localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  document.querySelectorAll('.accent-dot').forEach(dot => {
    dot.classList.toggle('active', dot.getAttribute('data-a') === accent);
  });
}

function loadTheme() {
  const mode = localStorage.getItem(MODE_STORAGE_KEY) || 'dark';
  const accent = localStorage.getItem(ACCENT_STORAGE_KEY) || 'violet';
  setMode(mode);
  setAccent(accent);
}

// ========== API Key 管理 ==========
const API_KEY_STORAGE_KEY = 'readmerank_deepseek_key';

function getApiKey() {
  return document.getElementById('apiKeyInput').value.trim();
}

function saveApiKey() {
  const key = document.getElementById('apiKeyInput').value.trim();
  if (key) localStorage.setItem(API_KEY_STORAGE_KEY, key);
}

function loadApiKey() {
  const saved = localStorage.getItem(API_KEY_STORAGE_KEY) || '';
  document.getElementById('apiKeyInput').value = saved;
}

function toggleApiKeyVisibility() {
  const input = document.getElementById('apiKeyInput');
  const btn = document.getElementById('visibilityBtn');
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = '🙈';
  } else {
    input.type = 'password';
    btn.textContent = '👁';
  }
}

// ========== 工具函数 ==========
function fillExample(url) {
  document.getElementById('repoInput').value = url;
}

function showLoading() {
  document.getElementById('loading').classList.remove('hidden');
  document.getElementById('errorBox').classList.add('hidden');
  document.getElementById('resultSection').classList.add('hidden');
}

function hideLoading() {
  document.getElementById('loading').classList.add('hidden');
}

function showError(msg) {
  const box = document.getElementById('errorBox');
  box.textContent = '❌ ' + msg;
  box.classList.remove('hidden');
}

function showResult(data) {
  document.getElementById('resultSection').classList.remove('hidden');

  // 基本信息
  document.getElementById('repoName').textContent = data.repo;

  // 总分
  const totalScore = data.result.totalScore;
  const scoreEl = document.getElementById('totalScore');
  scoreEl.textContent = totalScore;

  const circle = document.getElementById('scoreCircle');
  circle.className = 'score-circle';
  if (totalScore >= 40) circle.classList.add('excellent');
  else if (totalScore >= 30) circle.classList.add('good');
  else if (totalScore >= 20) circle.classList.add('average');
  else circle.classList.add('poor');

  // 总评
  document.getElementById('summaryText').textContent = data.result.summary;

  // 分项评分
  const dims = ['completeness', 'readability', 'professionalism', 'examples', 'visual'];

  dims.forEach(dim => {
    const s = data.result.scores[dim];
    document.getElementById(`score-${dim}`).textContent = s.score;
    document.getElementById(`reason-${dim}`).textContent = s.reason || '';
  });

  // 优点
  const strengthsList = document.getElementById('strengthsList');
  strengthsList.innerHTML = '';
  (data.result.strengths || []).forEach(item => {
    const li = document.createElement('li');
    li.textContent = item;
    strengthsList.appendChild(li);
  });

  // 不足
  const weaknessesList = document.getElementById('weaknessesList');
  weaknessesList.innerHTML = '';
  (data.result.weaknesses || []).forEach(item => {
    const li = document.createElement('li');
    li.textContent = item;
    weaknessesList.appendChild(li);
  });

  // 改进建议
  const suggestionsList = document.getElementById('suggestionsList');
  suggestionsList.innerHTML = '';
  (data.result.suggestions || []).forEach(item => {
    const li = document.createElement('li');
    li.textContent = item;
    suggestionsList.appendChild(li);
  });

  // README 预览
  document.getElementById('readmePreviewContent').textContent = data.readmePreview;

  // 滚动到结果
  document.getElementById('resultSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ========== 主函数 ==========
async function analyzeRepo() {
  const input = document.getElementById('repoInput').value.trim();
  if (!input) { showError('请输入 GitHub 仓库地址'); return; }

  const apiKey = getApiKey();
  if (!apiKey) { showError('请先填入 DeepSeek API Key'); return; }
  if (!apiKey.startsWith('sk-')) { showError('API Key 格式不正确，应以 sk- 开头'); return; }

  saveApiKey(); // 保存到 localStorage

  showLoading();
  document.getElementById('analyzeBtn').disabled = true;
  document.getElementById('analyzeBtn').textContent = '⏳ 分析中...';

  try {
    const response = await fetch('/api/rank', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repoUrl: input, apiKey })
    });
    const data = await response.json();

    hideLoading();
    document.getElementById('analyzeBtn').disabled = false;
    document.getElementById('analyzeBtn').textContent = '🔍 开始评分';

    if (data.success) {
      showResult(data);
    } else {
      showError(data.error || '分析失败，请重试');
    }
  } catch (err) {
    hideLoading();
    document.getElementById('analyzeBtn').disabled = false;
    document.getElementById('analyzeBtn').textContent = '🔍 开始评分';
    showError('网络错误：' + err.message);
  }
}

// ========== 初始化 ==========
document.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadApiKey();

  document.getElementById('repoInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') analyzeRepo();
  });
});
