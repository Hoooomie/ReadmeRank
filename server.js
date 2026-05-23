const express = require('express');
const https = require('https');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static('public'));

// ========== 配置区 ==========
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY || 'YOUR_DEEPSEEK_KEY_HERE';
const DEEPSEEK_BASE_URL = 'https://api.deepseek.com/chat/completions';
// GLM 备用配置（如需切换，取消注释并填入 key）
// const GLM_API_KEY = process.env.GLM_API_KEY || 'YOUR_GLM_KEY_HERE';
// const GLM_BASE_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

// ========== GitHub README 抓取 ==========
async function fetchGitHubReadme(owner, repo) {
  const url = `https://api.github.com/repos/${owner}/${repo}/readme`;
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'ReadmeRank' } }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          return reject(new Error(`GitHub API 返回 ${res.statusCode}: ${data}`));
        }
        try {
          const json = JSON.parse(data);
          // GitHub API 返回 base64 编码的 README
          const content = Buffer.from(json.content, 'base64').toString('utf-8');
          resolve({ content, encoding: json.encoding, download_url: json.download_url });
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

// 调用 DeepSeek API 进行评分（apiKey 由前端传入）
async function callDeepSeek(readmeContent, repoUrl, apiKey) {
  if (!apiKey || apiKey === 'YOUR_DEEPSEEK_KEY_HERE') {
    throw new Error('请在页面上填入有效的 DeepSeek API Key');
  }
  console.log(`[DEBUG] API Key 长度: ${apiKey.length}, 前缀: ${apiKey.slice(0, 8)}...`);
  const prompt = `你是一个专业的开源项目评估专家。请对以下 GitHub 项目的 README 文件进行全方位评分。

仓库地址: ${repoUrl}

README 内容:
---
${readmeContent.slice(0, 8000)}
---

请严格按照以下 JSON 格式返回评分结果（不要包含其他文字）：
{
  "scores": {
    "completeness": {"score": 0, "reason": "..."},
    "readability": {"score": 0, "reason": "..."},
    "professionalism": {"score": 0, "reason": "..."},
    "examples": {"score": 0, "reason": "..."},
    "visual": {"score": 0, "reason": "..."}
  },
  "totalScore": 0,
  "summary": "总体评价（2-3句话）",
  "suggestions": [
    "改进建议1",
    "改进建议2",
    "改进建议3"
  ],
  "strengths": [
    "优点1",
    "优点2"
  ],
  "weaknesses": [
    "不足1",
    "不足2"
  ]
}

评分标准:
- completeness (完整性 0-10): 是否有项目介绍、安装说明、使用文档、API/配置说明、贡献指南
- readability (可读性 0-10): 语言是否清晰、结构是否合理、是否有目录导航、段落划分
- professionalism (专业性 0-10): 是否有徽章(badge)、许可证、版本信息、作者信息
- examples (示例丰富度 0-10): 是否有代码示例、截图、快速开始教程、使用案例
- visual (视觉排版 0-10): 表格使用、代码块语法高亮、emoji 使用、整体美观度

请务必只返回合法的 JSON，不要添加 markdown 代码块标记。`;

  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: 'deepseek-chat',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 2000
    });

    const url = new URL(DEEPSEEK_BASE_URL);
    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body)
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) return reject(new Error(json.error.message));
          const text = json.choices[0].message.content;
          // 清理可能的 markdown 标记
          const cleanText = text.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
          resolve(JSON.parse(cleanText));
        } catch (e) {
          reject(new Error(`解析 API 响应失败: ${e.message}\n原始响应: ${data.slice(0, 500)}`));
        }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

// ========== 路由 ==========
// 抓取 README 并评分
app.post('/api/rank', async (req, res) => {
  const { repoUrl, apiKey } = req.body;
  if (!repoUrl) return res.status(400).json({ error: '缺少 repoUrl 参数' });

  // 解析 GitHub URL: github.com/owner/repo
  const match = repoUrl.match(/github\.com\/([^\/]+)\/([^\/\?#]+)/i);
  if (!match) return res.status(400).json({ error: '无效的 GitHub 仓库地址格式' });

  const owner = match[1];
  const repo = match[2];

  try {
    // 1. 抓取 README
    const readme = await fetchGitHubReadme(owner, repo);

    // 2. 调用 DeepSeek 评分（使用前端传入的 apiKey）
    const result = await callDeepSeek(readme.content, repoUrl, apiKey);

    res.json({
      success: true,
      repo: `${owner}/${repo}`,
      readmePreview: readme.content.slice(0, 500),
      result
    });
  } catch (err) {
    console.error('评分失败:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`📊 ReadmeRank 服务已启动: http://localhost:${PORT}`);
  console.log('提示: 请在 .env 或环境变量中设置 DEEPSEEK_API_KEY');
});
