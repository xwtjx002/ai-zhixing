# AI 知行社

一个面向中文学习者的 AI 学习门户：每日官方资讯、通俗术语词典、每日知识库、降本增效教程、国内外主流 Agent 上手教程、可量化段位、装备库与 90 天学习路径。

线上地址：<https://xwtjx002.github.io/ai-zhixing/>

## 本地运行

```powershell
npm install
npm run dev
```

开发地址：`http://localhost:5173`

```powershell
npm run test       # 工具函数、内容数据与更新脚本测试
npm run test:e2e   # 真实浏览器交互与移动端测试
npm run build      # 类型检查与生产构建
npm run preview    # 预览生产版本
```

Windows 下端到端测试默认使用系统 Edge；其他系统可先运行 `npx playwright install chromium`。所有密钥均通过服务端环境变量读取，`.env` 已加入 `.gitignore`，不要提交到仓库。

## 内容与功能

| 板块 | 内容 |
| --- | --- |
| 今日 AI | 分类筛选、原文链接、收藏与稍后读，本地持久化 |
| 术语词典 | 12 个核心术语，专业解释、大白话、例子、用途、常见误区、官方文档链接 |
| 每日知识库 | 知识条目按日期轮换，每日一练可看提示与答案，答题记录本地保存 |
| 降本增效 | 3 条完整教程、可复制提示词、验收指标、ROI 计算器、配套工具链接 |
| Agent 上手教程 | 国内 10 个 + 国外 10 个主流 Agent，每个含前置条件、分步操作、可复制命令、自检、交付物、进阶、坑位与自测清单 |
| 段位进阶 | 入门 / 进阶 / 精通 / 大神 四段共 8 级，四道量化门槛逐条判定，每级有实操考核与交付物 |
| AI 变现 | 3 条商业验证路线，含分日步骤、邀约话术、试点报价实验与风险提示 |
| 装备库 | 12 类 AI 装备的 3D 翻转卡，分类检索、最多 3 件参数对比、官方链接 |
| 学习路径 | 6 阶段 31 个可验收任务，含能力雷达、XP、阶段作品验收、成就墙与随机派发 |
| 全站搜索 | `Ctrl / Cmd + K`，覆盖 Agent 教程、术语、工作流、变现路线与资讯 |

### 段位怎么算

晋升是「与」关系，四道门槛全部满足才升级：

1. 累计 XP ≥ 门槛（任务 XP + Agent 教程 XP）
2. 指定阶段全部任务通关
3. 已完成的「实战」档任务数 ≥ 门槛
4. 已验收的阶段作品数 ≥ 门槛

XP 上限 3935（31 个任务 2125 + 20 个教程 1810），最高段位门槛 3400，做完全部内容一定可达。阶段作品验收是独立状态，和「任务全勾」分开计。

### 可跳转链接

站内所有教学元素都带可跳转链接，统一走一套路由：

- `#anchor`：平滑滚动到对应板块
- `term:id`：打开对应术语详情
- `agent:id`：打开对应 Agent 教程
- `https://...`：新窗口打开并加 `rel="noopener noreferrer"`

术语、任务、阶段延伸资料、工作流、装备都挂了这套链接。

## 每日更新

### 资讯

网站优先读取 `public/data/news.json`，失败时回退到 `src/data/content.ts` 中的已核验内容，不会白屏。

```powershell
npm run update:news
```

脚本抓取 OpenAI、Google Research、Google DeepMind、Hugging Face、Microsoft 与 NVIDIA 等公开 RSS / Atom 信源，合并 `scripts/curated-news.json` 的人工精选，按链接去重并保留近 30 天内容。单个信源失败不中断其他信源，全部失败时保留上一次数据。

### 知识库

```powershell
npm run update:knowledge
```

脚本做三件事：

1. 读取人工策展的 `scripts/curated-knowledge.json`（24 条知识 + 20 道每日一练）。
2. 按日期确定性轮换，保证每天打开看到的内容不同。
3. 如果配置了模型密钥，再让模型补 2 条新知识 + 1 道新题，累积在 `public/data/knowledge.json` 里，不污染人工策展文件。生成内容会做严格校验：标题与正文长度、标签白名单、链接必须是官方文档域名、按标题去重、总量封顶。

不配置密钥也能跑，只是没有新增条目。往 `scripts/curated-knowledge.json` 里追加条目再推送，同样会更新知识库。

`.github/workflows/daily-news.yml` 已配置为北京时间每天 08:30 同时更新资讯与知识库，提交后自动触发重新部署。部署到 GitHub 后需要启用 Actions 并赋予工作流写入内容的权限。

### 可选：生成中文导读与每日新知识

在 GitHub 仓库的 **Actions secrets** 中配置：

- `OPENAI_API_KEY`：仅用于服务端更新脚本，绝不能写入 `src/` 或任何 `VITE_` 变量。
- `OPENAI_MODEL`（可选，配置在 Actions variables）：默认 `gpt-4o-mini`。

密钥请求失败时自动降级为原始摘要与已有知识条目，不影响更新。

## 部署到 GitHub Pages

仓库已内置 `.github/workflows/deploy-pages.yml`，推送到 `main` 即自动构建并发布，无需本地上传 `dist/`。

一次性设置：

1. 在 GitHub 新建仓库并把本项目推送上去（默认分支 `main`）。
2. 打开仓库 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**。
3. 推送后在 **Actions** 里查看「部署到 GitHub Pages」工作流，完成后地址为 `https://<用户名>.github.io/<仓库名>/`。

`vite.config.ts` 使用相对 base（`./`），同一份产物在仓库子路径、用户主页根路径和自定义域名下都能正常加载。运行时读取数据的路径统一走 `import.meta.env.BASE_URL`，子路径下不会 404。需要绝对路径时用 `VITE_BASE=/<仓库名>/ npm run build` 覆盖。

`public/.nojekyll` 会随产物发布，避免 Jekyll 处理静态资源。免费账号的 Pages 需要仓库为 public；私有仓库需要 GitHub Pro。

## 其他静态托管

运行 `npm run build` 后，将 `dist/` 发布到任意静态托管服务。若启用每日更新，请确保定时任务先执行更新脚本，再构建并发布。项目不要求数据库，收藏、学习进度、答题记录与段位状态仅存储在用户浏览器 localStorage 中。

## 内容边界

公开企业案例多为企业或供应商自述，不代表普遍结果，也不构成个人收益承诺。高风险医疗、法律、金融与人事决策必须保留专业审核。资讯摘要是学习导读，具体事实、参数和时效以原始信源为准。Agent 教程中的定价与额度会变动，使用前请以官方定价页为准。
