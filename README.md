# 🌙 RorLaDream — 多角色 AI 互动小说引擎

多个独立人格的 AI 角色进入同一个聊天室：互相交谈、争论、结盟、发展关系、推进剧情。
真实后端 + 持久化数据库 + 强记忆引擎。**完全免费，无需充值**（内置 Pollinations 免费 AI，也支持自带更强模型）。

## ✨ 已实现功能

| 模块 | 功能 |
|---|---|
| 多供应商 AI 池 | Groq/Gemini/OpenRouter/Cerebras/Mistral 免费档自动故障转移 + Pollinations 兜底 |
| 多 Agent 聊天室 | 2-20+ 角色同房间、角色互相回应、发言调度器（防刷屏防死循环）、@点名、指定发言、全体发言、自动/手动模式 |
| 三种模式 | 🎭 我行动·角色反应 / 📖 AI 讲故事 / ✨ 两者同时 |
| 强记忆引擎 | 8 层记忆（即时/情节/人物/关系/世界/目标/偏好/摘要）持久化在 SQLite，关键词+重要性+时间衰减混合检索，每轮生成前按角色检索 |
| 秘密与知识边界 | 角色秘密只有本人和知情者可见，AI 提示词层强制隔离，刷新/重登后状态完整恢复 |
| 剧情逻辑 | 世界状态、时间线、任务、物品、承诺、关系全部入库；关系发展遵循"缓慢自然"规则 |
| 随机遭遇 | 路人 NPC 按概率出场、无人互动自动离场；主人公单独相处时路人不会乱入；每次出场记录原因 |
| 世界知识包 | 内置时代×国家风物知识（食物/气候/物种/建筑/物件/称谓/习俗，古代+现代，中/日/英/法/美/中东/印度等），自动注入提示词；每轮发言角色还会带上自己此刻检索到的相关记忆 |
| 人文社科知识 | 心理学（大五人格/依恋类型/防御机制/认知偏差/创伤反应）、历史学、哲学、神学思想、科学方法论与伪科学辨识、地理学、悬疑推理逻辑（演绎/密室/红鲱鱼）、世界各地美食、时尚演变（古代→现代）、电影叙事与娱乐知识，全部自动注入 |
| 外界资料检索 | 🔎 一键查资料，12 个领域：新闻(Google News RSS)/文学(维基语录)/心理/文明·历史/哲学·神学/科学/地理/美食/电影·娱乐/时尚/悬疑·逻辑（全部免费无 key）；AI 在对话触及任何知识领域时会**自动检索**并融入剧情（可在设置关闭）；资料自动存入记忆库供后续引用（来源链接保留）；429 自动退避重试 |
| 外界资料检索 | 🔎 一键查维基百科（免费无 key）；AI 在剧情涉及现实知识时也会**自动检索**（可在设置关闭）；资料自动存入记忆库，后续章节可被角色合理引用（来源链接保留） |
| 日常生活 | 角色会饿、累、生病、走运/倒霉，情绪随事件波动 |
| 无需建角色开局 | 写下主题+指令 → AI 立刻生成开场、世界观和性格迥异的角色阵容（也可不要自动阵容） |
| 小说编辑器 | 章节管理、手动/AI 长篇续写（2500-5000 字/次）、选中文本润色/扩写/改写/续写、导出 TXT / Markdown |
| 🧬 AI 训练师 | 从零创造自己的角色 AI：聊天 + 教学（问答示范/知识/说话风格）+ 聊天自动学习，训练数据永久保存在数据库；训练完可导出「大脑文件」（JSON），导入任意另一个部署了本项目的网站继续使用 |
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

### 第 1 步：创建免费持久化数据库（必做，否则重启丢数据）

Render 等免费托管平台的磁盘是临时的，重启/重新部署会清空 SQLite 文件。
用 **Turso**（SQLite 官方云服务，免费档无需信用卡）做持久化：

1. 打开 [turso.tech](https://turso.tech) → 用 GitHub 账号注册
2. 创建数据库：**Create Database** → 起名（如 `rorladream`）→ 位置选离你近的
3. 进入数据库详情页，拿到两个值：
   - **Database URL**（`libsql://xxxx.turso.io`）
   - **Database Token**（点 "Create Token" 生成）
4. 部署平台环境变量里配置：
   - `TURSO_DATABASE_URL` = libsql://xxxx.turso.io
   - `TURSO_AUTH_TOKEN` = 生成的 token

配置后所有故事、角色、记忆、账号永久保存，重启/重新部署/换设备都不丢。
（不配置也能跑，用本地 SQLite，但托管平台上重启会丢数据。）

### 第 2 步：部署到 Render（免费）

1. 打开 [render.com](https://render.com) → 用 GitHub 登录
2. **New → Web Service** → 选择本仓库
3. 配置：
   - Build Command：留空
   - Start Command：`node server.js`
   - Instance Type：Free
   - 环境变量：第 1 步的两个 Turso 变量 + 下一节的 AI key
4. Create Web Service，2-3 分钟后得到公网网址

### 登录与稳定性说明

- 会话采用**滑动续期**：每次使用自动延长 365 天，登录状态长期保持；登录令牌同时保存在浏览器 localStorage（Bearer 令牌），cookie 丢失也能自动恢复登录，资料和故事记录都不会丢
- 登录令牌同时保存在浏览器 localStorage（Bearer 令牌），cookie 丢失也能自动恢复登录
- Render 免费版闲置 15 分钟会休眠，首次打开需等约 30 秒唤醒（可把网址挂到 [cron-job.org](https://cron-job.org) 免费每 10 分钟 ping 一次保持唤醒）

## 🔑 多供应商免费 AI 池（推荐配置，接近无限额度）

内置 6 个供应商的自动故障转移：任何一家限流/超额，自动无缝切换下一家，全部失败才回落 Pollinations 免费匿名接口。
在托管平台（Render 等）的环境变量里加上你注册的免费 key 即可（全部免费、无需信用卡）。
**不配任何 key 也能正常使用**（内置匿名免费 AI，日常聊天足够；高频连续生成偶尔限流，等几分钟自动恢复）。
注册不了国内平台（需要 +86 手机号）的话，推荐用 **Google 账号**在 [aistudio.google.com/apikey](https://aistudio.google.com/apikey) 免费领取 Gemini key（无需信用卡、无需充值）：

| 环境变量 | 去哪领 key | 免费模型（默认） | 免费额度量级 |
|---|---|---|---|
| `ZHIPU_API_KEY` | [bigmodel.cn](https://open.bigmodel.cn)（智谱，注册即送） | `glm-4.7-flash`（**免费模型里最强**，30B MoE、200K 上下文） | 无限期免费 |
| `XFYUN_API_KEY` | [xinghuo.xfyun.cn](https://xinghuo.xfyun.cn/sparkapi)（讯飞星火，控制台拿 APIPassword） | `lite` | **永久免费** |
| `SILICONFLOW_API_KEY` | [siliconflow.cn](https://cloud.siliconflow.cn)（硅基流动，注册即送额度） | `Qwen/Qwen3-8B` | 永久免费档 + 赠送金 |
| `MODELSCOPE_TOKEN` | [modelscope.cn](https://modelscope.cn)（魔搭，点"访问令牌"） | `Qwen/Qwen3-8B` | 免费 2000 次/天/模型 |
| `DASHSCOPE_API_KEY` | [aliyun.com 百炼](https://bailian.console.aliyun.com)（阿里） | `qwen-turbo` | 新用户 100 万 token 试用 |
| `QIANFAN_API_KEY` | [cloud.baidu.com 千帆](https://cloud.baidu.com/product/wenxinworkshop)（百度） | `ernie-speed-128k` | 永久免费 |
| `HUNYUAN_API_KEY` | [腾讯云混元](https://cloud.tencent.com/product/hunyuan) | `hunyuan-lite` | 永久免费 |
| `GROQ_API_KEY` | [console.groq.com/keys](https://console.groq.com/keys) | `llama-3.3-70b-versatile`（极快） | ~14,400 次/天 |
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | `gemini-2.0-flash`（聪明，长文好） | ~1,500 次/天 |
| `OPENROUTER_API_KEY` | [openrouter.ai/keys](https://openrouter.ai/settings/keys) | `deepseek/deepseek-chat-v3-0324:free` | ~1,000 次/天 |
| `CEREBRAS_API_KEY` | [cloud.cerebras.ai](https://cloud.cerebras.ai) | `llama-3.3-70b` | 数千次/天 |
| `MISTRAL_API_KEY` | [console.mistral.ai](https://console.mistral.ai)（选 Experiment 免费档） | `mistral-small-latest` | 10 亿次 token/月 |
| `AI_BASE_URL` + `AI_KEY` + `AI_MODEL` | 任意 OpenAI 兼容接口 | 自定 | 自定 |

每个供应商也可用 `GROQ_MODEL` / `GEMINI_MODEL` 等环境变量改模型。
**建议至少配 Groq + Gemini 两个 key**：合计每天约 1.5 万次 AI 调用 ≈ 数百个剧情回合，个人使用基本等于无限。

配 key 前也能用（Pollinations 匿名档），但共享 IP 下限流较严（HTTP 402 时请等几分钟或配 key）。

## 🧬 AI 训练师（从零创造并训练你自己的 AI）

在侧栏「🧬 AI 训练师」或首页「🧬 AI 训练师」按钮进入：

1. **创造**：起名字、写人格设定、说话方式、开场白、世界观背景知识
2. **训练**（三种方式，训练数据永久保存在数据库）：
   - 🎓 **教它**：点「＋教它」或对话气泡上的 🎓，告诉它「别人这么说时该怎么答」（问答示范）、「应该知道什么」（知识）、「该怎么说话」（说话风格）
   - 💬 **聊天自学**：开启后每轮对话自动存入训练库（可在 AI 设置里关闭）
   - 🧠 **检索式大脑**：每次回复前自动按相关度 + 权重检索学过的问答/知识/风格注入提示词，教得越多它越像你想要的样子
3. **毕业搬家**：训练满意后点「🧠 导出」下载大脑文件（`.brain.json`），之后在**另一个部署了本项目的网站**上点「创造新 AI → 导入大脑文件」即可完整还原（人格 + 全部训练数据）

大脑文件格式（`format: rorla-brain`）：

```json
{
  "format": "rorla-brain",
  "version": 1,
  "bot": { "name": "…", "persona": "…", "tone": "…", "greeting": "…", "knowledge": "…", "language": "zh", "temperature": 0.9, "auto_learn": true },
  "training": [ { "kind": "qa|fact|style|chat", "input": "…", "output": "…", "weight": 5 } ]
}
```

任何网站只要实现 `POST /api/bots/import`（body 为 `{ "brain": <大脑文件 JSON> }`，文件本身也可以直接作为 body 传入）即可接收这个文件；本仓库的部署自带该接口。

## 🏠 AI 之家（让训练好的 AI 住进另一个网站）

仓库内的 [`home/`](home/) 目录是一个**独立零依赖网站**，专门给训练好的 AI 住：

1. 在主站把 AI 训练好 → 点「🧠 导出」下载大脑文件
2. 在 AI 之家点「🧠 让 AI 住进来」上传这个文件 → 它带着全部人格和训练记忆住进来，直接聊天
3. 可以同时住多个 AI；大脑文件也存在浏览器里，可随时再下载或让它搬走

部署（免费，和主站同一个仓库）：

- Render 上用本仓库再建一个 Web Service，**Root Directory 填 `home`**，Start Command `node server.js`，其余同主站
- AI 之家是无状态站点：大脑文件存在访客浏览器 localStorage，密钥只放在服务端环境变量（不配 key 也能用内置免费匿名 AI）

## 📁 结构

```
server.js        HTTP 服务 + 全部 API（认证/限流/路由）
src/db.js        SQLite 表结构（users/stories/characters/relationships/messages/memories/…）
src/ai.js        AI 客户端（免费接口 + 可选自带模型 + 请求队列 + JSON 截断修复）
src/engines.js   记忆/调度/遭遇/关系/多Agent回合/开局/摘要 引擎
src/trainer.js   AI 训练师（提示词构建/训练数据检索/大脑文件导出导入）
home/           AI 之家（独立站点：上传大脑文件让训练好的 AI 住进来聊天）
public/          前端（蓝色主题、响应式、中英双语）
test.js          端到端测试（真实 AI 调用，21 项断言）
```

## ⚠️ 未实现 / 需要配置的功能（如实说明）

- **Google 账号登录**：需要你自己的 Google OAuth Client ID/Secret 才能启用，当前为本地账号密码登录（数据按账号隔离）
- **网络图片搜索**：图片搜索 API 需要付费 key；已实现免费 AI 生成场景图 + 手动添加图片链接/上传
- **向量语义检索**：当前为关键词+结构化检索（未伪称语义检索）；接入带 embedding 的模型后可升级
