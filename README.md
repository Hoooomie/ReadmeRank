# 📊 ReadmeRank

给开源项目的 README 打分，获取专业改进建议。

## 功能

- 输入 GitHub 仓库地址，自动抓取 README 并评分
- 五维评分体系：完整性、可读性、专业性、示例丰富度、视觉排版
- 列出优点、不足与改进建议
- 支持夜间/日间模式 + 5 种主题色自由切换
- API Key 仅保存在本地浏览器，无需服务端配置

## 技术栈

- **后端**：Node.js + Express
- **前端**：原生 HTML / CSS / JS
- **AI 评分**：DeepSeek API（OpenAI 兼容接口）

## 快速开始

```bash
# 安装依赖
npm install

# 启动服务
npm start
```

打开浏览器访问 `http://localhost:3000`，在页面上填入你的 DeepSeek API Key 即可使用。

## 项目结构

```
ReadmeRank/
├── server.js          # Express 后端服务
├── package.json
├── .gitignore
└── public/
    ├── index.html     # 前端页面
    ├── style.css      # 样式（含主题系统）
    └── app.js         # 前端交互逻辑
```

## License

MIT
