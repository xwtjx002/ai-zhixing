# AI 知行社

一个面向中文学习者的 AI 学习门户，包含每日官方资讯、通俗术语词典、降本增效教程、AI 商业验证路线与可保存的 60 天学习路径。

## 本地运行

```powershell
npm install
npm run dev
```

开发地址：`http://localhost:5173`

```powershell
npm run test       # 工具函数与内容数据测试
npm run test:e2e   # 真实浏览器交互与移动端测试
npm run build      # 类型检查与生产构建
npm run preview    # 预览生产版本
```

Windows 下端到端测试默认使用系统 Edge；其他系统可先运行 `npx playwright install chromium`。所有密钥均通过服务端环境变量读取，`.env` 已加入 `.gitignore`，不要提交到仓库。

## 每日资讯更新

网站优先读取 `public/data/news.json`，读取失败时自动使用 `src/data/content.ts` 中的已核验近期内容，不会白屏。

手动更新：

```powershell
npm run update:news
```

更新脚本会：

1. 抓取 OpenAI、Google Research、Google DeepMind、Hugging Face、Microsoft 与 NVIDIA 等公开 RSS / Atom 信源。
2. 合并 `scripts/curated-news.json` 中的人工精选中文导读；同一原文链接优先保留人工版本，再按链接去重并保留近 30 天内容。
3. 单个信源失败不会中断其他信源；全部失败时保留上一次生成的数据。
4. 输出到 `public/data/news.json`，前端刷新即可读取，不需要 API 服务。

`.github/workflows/daily-news.yml` 已配置为北京时间每天 08:30 更新。部署到 GitHub 后，需要启用 Actions，并赋予工作流写入内容的权限。其他静态托管平台也可设置每日运行 `npm run update:news && npm run build` 的定时构建。

### 可选：生成中文导读

不配置密钥时，脚本保留原始标题和摘要，分类、学习提示由规则生成。若希望自动转成中文导读，可在 GitHub 仓库的 **Actions secrets** 中配置：

- `OPENAI_API_KEY`：仅用于服务端更新脚本，绝不能写入 `src/` 或任何 `VITE_` 变量。
- `OPENAI_MODEL`（可选，配置在 Actions variables）：默认 `gpt-4o-mini`。

脚本会向所配置的模型发送公开文章标题与摘要，请求中文标题、摘要、重要性解释和行动建议。生成结果仍保留原文链接，并在页面提示用户核对原文。密钥请求失败时会自动降级为原始摘要，不影响更新。

## 内容与功能

- 今日 AI：分类筛选、原文链接、收藏与稍后读，本地持久化。
- 术语词典：12 个核心术语，专业解释、大白话、例子、用途和常见误区。
- 降本增效：3 条完整教程、可复制提示词、验收指标、ROI 计算器。
- 公开案例：Klarna、Morgan Stanley、Adobe，均附官方来源和适用边界。
- AI 变现：3 条商业验证路线，包含分日步骤、邀约话术、试点报价实验与风险提示。
- 学习路径：4 阶段、20 项可验收任务，含能力雷达、XP 段位、成就墙与随机派发，进度保存在当前浏览器。
- 装备库：12 类 AI 装备的 3D 翻转卡，支持分类检索与最多 3 件参数对比。
- 全站搜索：支持 `Ctrl / Cmd + K`，弹层支持 Escape 关闭和基础焦点循环。

## 部署到 GitHub Pages

仓库已内置 `.github/workflows/deploy-pages.yml`，推送到 `main` 即自动构建并发布，无需本地上传 `dist/`。

一次性设置：

1. 在 GitHub 新建仓库并把本项目推送上去（默认分支 `main`）。
2. 打开仓库 **Settings → Pages**，把 **Source** 设为 **GitHub Actions**。
3. 推送后在 **Actions** 里查看「部署到 GitHub Pages」工作流，完成后地址为 `https://<用户名>.github.io/<仓库名>/`。

`vite.config.ts` 使用相对 base（`./`），同一份产物在仓库子路径、用户主页根路径和自定义域名下都能正常加载，不必为仓库名重新构建。运行时读取资讯的路径也已改为 `import.meta.env.BASE_URL`，子路径下不会 404。需要绝对路径时用 `VITE_BASE=/<仓库名>/ npm run build` 覆盖。

`public/.nojekyll` 会随产物发布，避免 Jekyll 处理静态资源。免费账号的 Pages 需要仓库为 public；私有仓库需要 GitHub Pro。

想在本地验证子路径效果，可把 `dist/` 放到任意目录下的子文件夹再用静态服务器访问，例如 `npx serve dist` 后访问对应子路径。

## 其他静态托管

运行 `npm run build` 后，将 `dist/` 发布到任意静态托管服务。若启用每日更新，请确保定时任务先执行更新脚本，再构建并发布。项目不要求数据库，收藏和学习进度仅存储在用户浏览器 localStorage 中。

## 内容边界

公开企业案例多为企业或供应商自述，不代表普遍结果，也不构成个人收益承诺。高风险医疗、法律、金融与人事决策必须保留专业审核。资讯摘要是学习导读，具体事实、参数和时效以原始信源为准。
