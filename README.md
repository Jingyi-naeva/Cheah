# 🌙 RorLaDream — 多角色 AI 互动小说引擎

多个独立人格的 AI 角色进入同一个聊天室：互相交谈、争论、结盟、发展关系、推进剧情。
真实后端 + 持久化数据库 + 强记忆引擎。**完全免费，无需充值**（内置 Pollinations 免费 AI，也支持自带更强模型）。

## ✨ 已实现功能

| 模块 | 功能 |
|---|---|
| 多 Agent 聊天室 | 2-20+ 角色同房间、角色互相回应、发言调度器（防刷屏防死循环）、@点名、指定发言、全体发言、自动/手动模式 |
| 三种模式 | 🎭 我行动·角色反应 / 📖 AI 讲故事 / ✨ 两者同时 |
| 强记忆引擎 | 8 层记忆（即时/情节/人物/关系/世界/目标/偏好/摘要）持久化在 SQLite，关键词+重要性+时间衰减混合检索，每轮生成前按角色检索 |
| 秘密与知识边界 | 角色秘密只有本人和知情者可见，AI 提示词层强制隔离，刷新/重登后状态完整恢复 |
| 剧情逻辑 | 世界状态、时间线、任务、物品、承诺、关系全部入库；关系发展遵循"缓慢自然"规则 |
| 随机遭遇 | 路人 NPC 按概率出场、无人互动自动离场；主人公单独相处时路人不会乱入；每次出场记录原因 |
| 日常生活 | 角色会饿、累、生病、走运/倒霉，情绪随事件波动 |
| 无需建角色开局 | 写下主题+指令 → AI 立刻生成开场、世界观和性格迥异的角色阵容（也可不要自动阵容） |
| 小说编辑器 | 章节管理、手动/AI 长篇续写（2500-5000 字/次）、选中文本润色/扩写/改写/续写、导出 TXT / Markdown |
| 场景图 | 聊天室内按描述生成写实风格场景图（免费 AI 图像），支持外链图片 |
| 内容控制 | 成人内容(18+)开关需二次确认；全局创作指令（哪些细节必须遵守、哪些不能做） |
| 多语言 | 界面中文/English 切换；AI 输出语言按故事设置 |
| 安全 | 用户认证（scrypt 加盐哈希）、会话隔离、数据按用户隔离、API 速率限制、输入校验、服务端 AI 调用（密钥/接口不暴露给浏览器） |

## 🚀 本地运行

```bash
node server.js        # Node.js >= 22.5（内置 SQLite，无任何依赖）
# 打开 http://localhost:3000
```

## ☁️ 免费部署（获得公网网址）

1. 把本仓库推送到 GitHub
2. 在 [Render](https://render.com) / [Railway](https://railway.app) / [Koyeb](https://koyeb.com) 新建 Web Service：
   - 构建命令：无需（零依赖）
   - 启动命令：`node server.js`
   - 环境变量：`PORT`（平台自动注入）
3. 部署完成后即得到 `https://你的应用.onrender.com` 等公网地址

## 🔑 可选：接入更强的免费 AI

默认使用 Pollinations 免费接口（匿名档有速率限制，请求自动排队）。
如需更快更强（仍然免费），设置环境变量后重启即可：

| 环境变量 | 说明 |
|---|---|
| `AI_BASE_URL` | OpenAI 兼容接口地址，如 `https://openrouter.ai/api/v1/chat/completions` |
| `AI_KEY` | 对应的 API Key（推荐 [OpenRouter](https://openrouter.ai/keys) 免费模型或 [Google AI Studio](https://aistudio.google.com/apikey) 免费 key） |
| `AI_MODEL` | 模型名，如 `deepseek/deepseek-chat-v3-0324:free`、`google/gemini-2.0-flash-exp:free` |

配置后无速率限制、写作能力更强。

## 📁 结构

```
server.js        HTTP 服务 + 全部 API（认证/限流/路由）
src/db.js        SQLite 表结构（users/stories/characters/relationships/messages/memories/…）
src/ai.js        AI 客户端（免费接口 + 可选自带模型 + 请求队列 + JSON 截断修复）
src/engines.js   记忆/调度/遭遇/关系/多Agent回合/开局/摘要 引擎
public/          前端（蓝色主题、响应式、中英双语）
test.js          端到端测试（真实 AI 调用，21 项断言）
```

## ⚠️ 未实现 / 需要配置的功能（如实说明）

- **Google 账号登录**：需要你自己的 Google OAuth Client ID/Secret 才能启用，当前为本地账号密码登录（数据按账号隔离）
- **网络图片搜索**：图片搜索 API 需要付费 key；已实现免费 AI 生成场景图 + 手动添加图片链接/上传
- **向量语义检索**：当前为关键词+结构化检索（未伪称语义检索）；接入带 embedding 的模型后可升级
