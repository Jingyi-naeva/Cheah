# 🏠 AI 之家 — 从零创造并训练你自己的 AI

一个独立、零依赖（Node.js 22+ 内置 SQLite，无任何 npm 依赖）的网站：从零创造你的角色 AI，和它聊天、教它东西，训练数据永久保存在云端数据库。训练好还能导出「大脑文件」，带去任何别的网站。

## ✨ 功能

| 模块 | 功能 |
|---|---|
| 从零创造 | 起名字、写人格设定、说话方式、开场白、世界观背景知识 |
| 🎓 手动教学 | 三种课：问答示范（别人这么说时它该怎么答）/ 知识 / 说话风格；聊天时点气泡上的 🎓 一键纠正 |
| 💬 聊天自学 | 每轮对话自动存入训练库（可在设置里关闭） |
| 🧠 检索式大脑 | 每次回复前按相关度 + 权重检索学过的内容注入提示词，教得越多它越像你想要的样子 |
| 🧠 大脑文件 | 一键导出 `.json`（人格 + 全部训练数据）；任何部署了本项目的网站导入即可完整还原 |
| 多住户 | 侧栏管理多个 AI，随时切换聊天 |
| 账号系统 | 注册/登录（scrypt 加盐哈希）、会话滑动续期 365 天、数据按用户隔离、速率限制、服务端 AI 密钥不暴露 |

AI 接口使用免费多供应商池（智谱/硅基流动/Groq/Gemini 等，配置哪家 key 就用哪家，限流自动切换），**不配任何 key 也能用**（内置 Pollinations 免费匿名接口）。

## 🚀 本地运行

```bash
node server.js        # Node.js >= 22.5，零依赖
# 打开 http://localhost:3000
```

## ☁️ 免费部署到 Render

### 第 1 步：免费持久化数据库（Turso，必做，否则重启丢数据）

1. 打开 [turso.tech](https://turso.tech) → 用 GitHub 账号注册
2. **Create Database** → 起名 → 位置选离你近的
3. 拿到 **Database URL**（`libsql://xxxx.turso.io`）和 **Database Token**（点 Create Token）
4. 在 Render 的环境变量里配置：`TURSO_DATABASE_URL` 和 `TURSO_AUTH_TOKEN`

### 第 2 步：部署

1. 打开 [render.com](https://render.com) → GitHub 登录 → **New → Web Service** → 选本仓库（或直接 **New → Blueprint**）
2. Build Command 留空，Start Command `node server.js`，Instance Type 选 Free
3. 环境变量：第 1 步的两个 Turso 变量 + 可选的 AI key（如 `GEMINI_API_KEY` / `GROQ_API_KEY`）
4. Create Web Service，2-3 分钟后得到公网网址

> Render 免费版闲置 15 分钟会休眠，可把网址挂到 [cron-job.org](https://cron-job.org) 每 10 分钟 ping 一次保持唤醒。

### 🔑 免费 AI key（可选，推荐至少配两个）

| 环境变量 | 去哪领 key | 免费模型（默认） |
|---|---|---|
| `ZHIPU_API_KEY` | [bigmodel.cn](https://open.bigmodel.cn) | `glm-4.7-flash` |
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | `gemini-2.0-flash` |
| `GROQ_API_KEY` | [console.groq.com/keys](https://console.groq.com/keys) | `llama-3.3-70b-versatile` |
| `SILICONFLOW_API_KEY` | [siliconflow.cn](https://cloud.siliconflow.cn) | `Qwen/Qwen3-8B` |
| `OPENROUTER_API_KEY` | [openrouter.ai/keys](https://openrouter.ai/settings/keys) | `deepseek/deepseek-chat-v3-0324:free` |
| `CEREBRAS_API_KEY` | [cloud.cerebras.ai](https://cloud.cerebras.ai) | `llama-3.3-70b` |
| `MISTRAL_API_KEY` | [console.mistral.ai](https://console.mistral.ai) | `mistral-small-latest` |
| `AI_BASE_URL` + `AI_KEY` + `AI_MODEL` | 任意 OpenAI 兼容接口 | 自定 |

每个供应商也可用 `ZHIPU_MODEL` / `GEMINI_MODEL` 等环境变量改模型。

## 🧠 大脑文件格式（模型文件）

从「⚙ 设置旁的 🧠 导出」下载，格式 `format: rorla-brain`：

```json
{
  "format": "rorla-brain",
  "version": 1,
  "bot": { "name": "…", "persona": "…", "tone": "…", "greeting": "…", "knowledge": "…", "language": "zh", "temperature": 0.9, "auto_learn": true },
  "training": [ { "kind": "qa|fact|style|chat", "input": "…", "output": "…", "weight": 5 } ]
}
```

任何网站只要实现 `POST /api/bots/import`（body 为 `{ "brain": <大脑文件 JSON> }`，文件本身也可以直接作为 body 传入）即可接收；本项目的部署自带该接口，也可以点侧栏「🧠」导入别的网站搬来的 AI。

## 📁 结构

```
server.js        HTTP 服务 + 全部 API（认证/限流/路由）
src/db.js        SQLite/Turso 表结构（users/sessions/bots/bot_training/bot_messages）
src/ai.js        AI 客户端（免费接口池 + 请求队列）
src/trainer.js   训练引擎（提示词构建/训练数据检索/大脑文件导出导入）
public/          前端（单页应用，响应式）
```
