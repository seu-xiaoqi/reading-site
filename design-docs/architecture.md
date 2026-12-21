# 项目架构说明（reading-site）

本文档面向后续开发者与 AI 助手，系统说明**东南大学数学学院小七答疑室传承题库阅读站**的文件结构、数据契约、前端实现路径、样式体系及预留扩展接口。

---

## 1. 项目定位与技术栈

- **定位**：纯静态、零构建、零框架的单页应用（SPA），托管于 GitHub Pages。
- **核心设计**：上游题库仓库将审核定稿的 Markdown 题目离线打包为单一快照文件 `data.json`，本仓库仅负责静态展示、客户端路由、公式渲染、题目卡片化交互与全文检索。
- **技术栈**：原生 HTML5 + CSS3（CSS Variables / Grid / Flexbox / `<dialog>` / `<details>`）+ 原生 ES6 JavaScript（单 IIFE）+ 本地化 KaTeX（不依赖外部 CDN）。

---

## 2. 目录结构

```text
reading-site/
├── index.html          # 应用外壳（App Shell）：侧边栏、顶栏、#main 容器、搜索 <dialog>、页脚
├── app.js              # 全部前端逻辑：配置、数据加载、Hash 路由、卡片解析、渲染、搜索、事件绑定
├── style.css           # 全部样式：浅/深色主题变量、响应式断点、卡片/抽屉样式、打印样式
├── data.json           # 上游生成的只读题库快照（单行 JSON，当前收录 29 个小节 / 111 道题）
├── assets/             # 站点静态图片资源（如左上角透明背景品牌图标 logo.png）
├── vendor/             # 本地 KaTeX 静态资源（katex.min.js、katex.min.css、fonts/）
├── design-docs/        # 架构文档与变更记录（供开发者与 AI 快速查阅）
├── .nojekyll           # 告知 GitHub Pages 跳过 Jekyll 处理，原样托管静态资源
└── README.md           # 仓库简介
```

---

## 3. 数据契约（`data.json`）

应用启动时通过 `fetch('./data.json')` 一次性加载全量数据。

```json
{
  "schemaVersion": 1,
  "mode": "approved",
  "importedAt": "2026-11-27T09:12:05.777Z",
  "subjects": [
    {
      "id": "01-工科数学分析",
      "title": "工科数学分析",
      "chapters": [
        {
          "title": "一元函数的极限与连续",
          "order": 1,
          "sections": [
            {
              "id": "01-工科数学分析/01-一元函数的极限与连续/02-数列极限.md",
              "title": "数列极限",
              "questionCount": 15,
              "html": "<h1>...</h1>...",
              "searchText": "纯文本检索索引..."
            }
          ]
        }
      ]
    }
  ],
  "documents": [
    { "id": "about", "title": "关于题库", "html": "..." },
    { "id": "updates", "title": "更新记录", "html": "..." },
    { "id": "contributors", "title": "贡献者", "html": "..." }
  ]
}
```

### 正文 HTML 约定
- `section.html` 为上游 Markdown 预转换的 HTML：
  - `<h1>`：小节标题
  - `<h2>`：每道题起点（通常形如 `题目1`、`题目 1：...`，内部可能含行内公式）
  - `<h3>`：题目内部区块标题，约定关键词为 `想法`、`解答`、`易错点`；解答内部可能出现其他 `<h3>`（如 `（1）证明`）或 `<h4>`（如 `解法一`）
- **数学公式占位符**：不预渲染 KaTeX DOM，而是输出占位标签，由前端即时渲染：
  - 行内公式：`<span class="math-source" data-display="false" data-tex="..."></span>`
  - 块级公式：`<div class="math-source" data-display="true" data-tex="..."></div>`

---

## 4. 前端核心实现路径（`app.js`）

### 4.1 启动与状态
1. 读取 `localStorage` 恢复用户偏好：
   - `xiaoqi-theme`：`'dark'` -> `body.classList.add('dark')`
   - `xiaoqi-large`：`'1'` -> `body.classList.add('large-text')`
2. 检查 `SITE_CONFIG.brandIcon`：HTML 已通过 `<link rel="preload">` 和静态 `<img>` 直接渲染 `./assets/logo.png`（无默认 `7✦` 闪烁）；若 `SITE_CONFIG.brandIcon` 被改为其他路径，则动态覆写 `#brand-icon img` 的 `src`。
3. `fetch('./data.json')` 成功后：
   - 将 `subjects -> chapters -> sections` 扁平化为全局 `sections` 数组，并附加 `subjectId`、`subjectTitle`、`chapterTitle`。
   - 解析 `data.importedAt` 并写入页脚 `#last-updated`（格式：`Last Updated on YYYY-MM-DD`）。
   - 调用 `render()` 执行首次路由渲染。

### 4.2 Hash 路由（`render()` + `hashchange`）
路由格式统一为 `#/<kind>/<encodeURIComponent(id)>`：

| 路由 | 处理函数 | 说明 |
| --- | --- | --- |
| `#/home`（默认） | `home()` | Hero 横幅、学科卡片网格（2 列）、轻量「问题反馈」输入框（带 Issue 预填）与 `GitHub Star` 按钮 |
| `#/subject/<subjectId>` | `subjectPage(s)` | 学科统计 + 原生 `<details>` 章节折叠列表 |
| `#/read/<sectionId>` | `readPage(s)` | 面包屑（学科/章节/小节）、工具栏、题目卡片列表、右侧 Sticky 题目目录、上下节翻页 |
| `#/document/<docId>` | `documentPage(doc)` | 独立文档页（`updates`、`contributors`、`about`） |
| 其他 | 404 兜底 | 显示「这一页暂未收录」与返回首页按钮 |

### 4.3 题目卡片解析管线（`parseSectionHtml()` + `renderQuestionCard()`）
1. 用离屏 `<div>` 解析 `section.html`，提取首个 `<h1>` 作为页标题，保留首个 `<h2>` 之前的前置说明。
2. 判定题目起点：若该节存在匹配 `/^题目/` 的 `<h2>`，则仅以此类 `<h2>` 开启新卡片（避免误解析的 `<h2>` 拆出空卡片，并将其降级为 `<p>`）；否则退化为按所有 `<h2>` 拆分。
3. 卡片内部分区：忽略卡片间 `<hr>`；遇到 `<h3>` 文本为 `想法`、`解答`、`易错点` 时切换归属分区，其余子标题与节点留在当前分区。
4. 渲染结构：
   - `.question-card`（`id` 沿用原 `h2.id` 供目录平滑跳转）
     - `.question-head`：编号徽章 `.question-num` + 保留 `innerHTML` 的 `<h2 class="question-title">`
     - `.question-body.prose`：默认可见的题面
     - `.question-actions`：`[data-toggle="idea"]` 与 `[data-toggle="solution"]` 切换按钮
     - `[data-panel="idea"]`（默认 `hidden`）：解题想法抽屉
     - `[data-panel="solution"]`（默认 `hidden`）：完整解答抽屉，若有易错点则在其底部渲染 `.pitfall-box`
5. 卡片状态控制：`setDrawerState(cardEl, type, open)` 统一管理单题抽屉显隐、`aria-expanded`、按钮激活态及文案，并与顶部 `#toggle-all`（全部展开/收起）双向同步。

### 4.4 正文后处理
每次渲染阅读页或文档页后依次调用：
- `typeset(root)`：遍历 `.math-source`，调用本地 `katex.render(el.dataset.tex, el, { displayMode, throwOnError: true, strict: 'ignore', trust: false })`；渲染失败则添加 `.formula-error` 并降级显示源码。
- `fixLinks(root)`：重写 `.prose a`——将 `03-周更新记录.md` / `04-贡献者名单.md` / `README.md` 转为 `#/document/...`，将已收录小节路径转为 `#/read/...`，外链补 `target="_blank" rel="noopener noreferrer"`，未公开内部链接移除 `href`。

### 4.5 站内全文搜索（`search()`）
- 入口：侧边栏 `#search-open` 按钮或全局快捷键 `/` 打开原生 `<dialog id="search-dialog">`。
- 机制：输入 `120ms` 防抖，按空白分词进行大小写不敏感的 AND 匹配，检索范围覆盖学科名、章节名与小节的 `searchText`，最多展示 30 条并截取首词前后上下文片段。

---

## 5. 样式体系（`style.css`）

- **主题系统**：基于 `:root`（浅色宣纸米白 + 墨绿主色）与 `body.dark`（深青灰 + 柔和浅绿）CSS 变量切换；`body.large-text` 控制正文大字号模式。
- **响应式断点**：
  - `>= 1600px`：大屏 Hero 留白增强
  - `<= 1150px`：侧边栏收窄至 `240px`，右侧目录收窄
  - `<= 860px`：隐藏右侧目录，首页下半部分转为单列
  - `<= 680px`：侧边栏变为滑出式抽屉（`.sidebar.open` + `#shade`），学科卡片转为单列
- **打印样式（`@media print`）**：
  - 隐藏导航、顶栏、工具栏、目录、翻页、卡片按钮与所有浮层（含 `.skip`）。
  - 强制恢复白底黑字变量，`.question-list` 转为 `block` 且允许 `.question-card` 自然跨页，仅对题头、公式块、易错点框、引用与代码块设置 `break-inside: avoid`。

---

## 6. 预留接口与常见扩展点

1. **替换左上角品牌图标**：
   - **配置方式**：修改 `app.js` 顶部的 `SITE_CONFIG.brandIcon`（当前为 `'./assets/logo.png'`），或在 `index.html` 中直接更新 `<link rel="preload">`、`<link rel="icon">` 与 `#brand-icon img` 的路径（CSS 已预设 `36px × 36px` 圆形自适应裁切，不显示 `7✦` 占位）。
2. **配置 GitHub 仓库（Star 与 Issue 入口）**：
   - 修改 `app.js` 顶部的 `SITE_CONFIG.githubRepo`（默认 `'seu-xiaoqi/reading-site'`），首页 `GitHub Star` 按钮、Star 数 API 缓存请求与「问题反馈」表单提交目标会自动同步；留空则隐藏整个反馈区块。
3. **页脚最后更新时间**：
   - `#last-updated` 自动读取 `data.json` 顶层的 `importedAt` 字段，无需手动维护。
4. **新增学科时的注意点**：
   - `app.js` 中 `descriptions` 数组、侧边栏/首页学科图标（`i === 0 ? '∫' : 'A'`）目前按学科索引做了默认映射，新增第 3 门学科时可在对应位置补充映射（已有默认文案兜底）。
5. **单题粒度功能扩展（如收藏、打卡、纠错按钮）**：
   - 每道题均已封装为独立 `.question-card` 且拥有稳定 `section.id + card.id` 标识，可直接在 `renderQuestionCard()` 的 `.question-head` 或 `.question-actions` 中挂载按钮，配合 `localStorage` 或后端 API 持久化。
6. **未来“用户上传题目”接入点**：
   - 可在路由中新增 `#/submit` 视图并复用本地 `vendor/katex.min.js` 提供实时公式预览；提交层可对接 GitHub Issue 模板或轻量 Serverless 中转服务（支持上传题目图片并自动向题库仓库建 Issue，由题库建设组成员审核入库）。

---

## 7. 本地开发与预览

由于浏览器会拦截 `file://` 协议下的 `fetch('./data.json')`，本地预览需在项目根目录启动任意静态 HTTP 服务，例如：

```powershell
npx http-server . -c-1 -o
# 或使用 Node.js 内置 http 模块零依赖脚本 / 编辑器 Live Server 插件
```

---

## 8. 文档与更新记录规范

- 每次在 `design-docs/` 中新增变更记录（`changelog-YYYY-MM-DD.md`）时，需附上相关 git commit 的**前 6 位 hash 值**（同步题库时应同时注明上游 `math-problem-bank` 的同步区间及各次有效提交的前 6 位 hash，以及本仓库 `reading-site` 的基线 commit 前 6 位 hash），便于后续核对。

