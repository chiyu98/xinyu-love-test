# 心屿 XINYU · 恋爱依恋图鉴

> 你是怎样去爱的？10 道真实关系情境题，约 2 分钟，看清自己的依恋坐标、爱的超能力，以及让关系更稳的练习。

一款原创的恋爱依恋测试 **PWA 小程序**：奶油纸张质感 + 杂志编辑风排版，原生 HTML / CSS / JavaScript 编写，**零依赖、无构建、无后端**，可安装到桌面或主屏幕，**断网也能完整使用**。

**在线体验：** <https://chiyu98.github.io/xinyu-love-test/> —— 直接转发给朋友即可，手机浏览器打开就能用；支持「添加到主屏幕」，断网也能继续。

---

## 目录

- [功能一览](#功能一览)
- [本地运行](#本地运行)
- [部署与更新](#部署与更新)
- [测评说明：维度与计分](#测评说明维度与计分)
- [报告里有什么](#报告里有什么)
- [数据与隐私](#数据与隐私)
- [技术架构](#技术架构)
- [目录结构](#目录结构)
- [维护脚本](#维护脚本)
- [自动化实测](#自动化实测)
- [自定义指南](#自定义指南)
- [声明](#声明)

---

## 功能一览

| 模块 | 说明 |
| --- | --- |
| 首页 | 四种依恋姿态预览（可点开弹窗细读）、五个关系维度、答题流程、示例留言、结尾 CTA |
| 答题 | 10 道情境题；选项自动前进；支持上一题 / 下一题；作答进度实时写入本机，刷新不丢；随时退出、下次继续 |
| 分析过场 | 提交后约 2.5 秒的三步解读动画（`prefers-reduced-motion` 下缩短为 0.9 秒并关闭粒子） |
| 完整报告 | 安全指数、**依恋坐标四象限图**、**五维能量雷达图**、五维明细卡、类型深度解读、关系处方、3 个可勾选的「微小练习」、可复制的相处说明书、匹配建议、分享海报 |
| 分享海报 | 1080×1440 的 Canvas 海报，在本机即时绘制（含原创插画、分数、五维条形图），可下载 PNG 或复制分享文案；离线也可生成 |
| 我的记录 | 最近 30 条探索记录；查看报告、删除；若测试没做完，可从这里继续作答 |
| 键盘操作 | 答题页：`1–4` / `A–D` 选择，`←` 上一题，`Enter` 下一题，`Esc` 退出；弹窗支持 `Esc` 关闭与点击遮罩关闭 |
| PWA | `manifest.webmanifest` + 自托管图标 + Service Worker 预缓存；可安装、可离线刷新、可离线完成整次测试 |
| 适配 | 移动端优先（390×844 实测），完整覆盖桌面端（1440×900 实测）；所有插画为手写内联 SVG，不依赖外部图片 |

## 本地运行

项目不需要安装任何运行期依赖，也不需要构建。

```bash
cd xinyu-love-test

# 任选一种静态服务器
python -m http.server 8765 --bind 127.0.0.1
# 或 npx serve .

# 浏览器打开
# http://127.0.0.1:8765/
```

- **PWA / 离线 / 剪贴板** 需要 `http://localhost` 或 `https` 这类安全上下文；用 `http://127.0.0.1:8765` 即可。
- 直接双击 `index.html`（`file://`）也能完整答题、看报告、生成并下载海报；只是此环境下浏览器不提供 Service Worker，所以没有离线缓存。
- 部署到任何静态托管（GitHub Pages、Cloudflare Pages、Vercel、对象存储 + CDN 等）即可上线，无需服务端。若部署在子路径下，当前相对路径写法（`./`）可直接工作。

## 部署与更新

线上版本托管在 GitHub Pages：

- **在线地址**：<https://chiyu98.github.io/xinyu-love-test/>（已强制 HTTPS，HTTP 会自动跳转）
- **源码仓库**：<https://github.com/chiyu98/xinyu-love-test> —— `main` 分支保存完整源码、测试与文档
- **发布分支**：`gh-pages` —— 只包含运行期文件（`index.html`、`manifest.webmanifest`、`sw.js`、`assets/`、`README.md` 与 `.nojekyll`），`tests/` 不会对外暴露

发布或更新线上版本：

```bash
# 1. 改完后重新生成 Service Worker，并自检
node tests/build-sw.cjs
node tests/smoke-render.cjs

# 2. 提交源码与文档
git add -A && git commit -m "..." && git push origin main

# 3. 同步运行期文件到 gh-pages 分支并推送（触发 GitHub Pages 重建）
node tests/deploy-pages.cjs
```

`tests/deploy-pages.cjs` 会把 `gh-pages` 克隆到一个临时目录，用当前运行期文件全量覆盖后提交、推送；没有变化时不会产生提交，加 `--dry-run` 可只预览差异。推送后通常 1 分钟内构建完成；受 GitHub Pages 的 `max-age=600` 缓存影响，个别访客可能最多约 10 分钟后才看到新版页面。由于 `sw.js` 的版本号取自运行期文件的哈希，只要改动了任何运行期文件，已安装用户的旧缓存会被新 Service Worker 自动替换。

> 想换到其它平台（Cloudflare Pages、Vercel、Netlify、对象存储 + CDN 等）时，直接发布上述运行期文件（或整个仓库的 `gh-pages` 分支内容）即可，无需任何构建设置。

## 测评说明：维度与计分

### 理论背景

题目参考成人依恋理论中 **依恋焦虑** 与 **依恋回避** 两个核心维度（Hazan & Shaver, 1987；Brennan, Clark & Shaver, 1998）的划分思路，**全部情境与选项为原创编写**，不是任何现成量表的直译。它面向自我探索与沟通参考，不是心理测量学意义上的标准化量表。

### 题库结构

- 共 **10 题**，每题 4 个选项（A–D）。
- **5 个关系维度**，每个维度 2 题：

| 维度 | key | 英文 | 测什么 |
| --- | --- | --- | --- |
| 安全感 | `security` | SECURITY | 在关系里，你有多相信自己是值得被爱的、对方是可靠的 |
| 情绪弹性 | `emotion` | RESILIENCE | 冲突或低落时，你能否稳住自己、也稳住关系 |
| 主动表达 | `expression` | EXPRESSION | 需要与感受，你能否直接、清楚地说出来 |
| 亲密边界 | `boundary` | BOUNDARY | 亲近与独立之间，你能否找到舒服的距离 |
| 关系承诺 | `commitment` | COMMITMENT | 面对未来与不确定，你愿不愿意投入并一起建设 |

### 计分规则

每个选项都标有三个 0–3 的整数：`a`（依恋焦虑贡献）、`v`（依恋回避贡献）、`f`（所属维度贡献）。

1. **依恋焦虑、依恋回避**：各 10 题，原始分范围 0–30。
   `焦虑% = round(焦虑原始分 / 30 × 100)`，`回避% = round(回避原始分 / 30 × 100)`。
2. **四型判定**：以 **50%**（即原始分 **15 / 30**）为分界，与坐标图上的虚线一致。

   | 焦虑 \ 回避 | 低于 15（< 50%） | 15 及以上（≥ 50%） |
   | --- | --- | --- |
   | **低于 15** | 安全型 · 稳稳去爱 | 回避型 · 先躲一步 |
   | **15 及以上** | 焦虑型 · 用力靠近 | 恐惧型 · 进退之间 |

3. **五个维度**：每个维度 2 题，原始分 0–6，`维度% = round(原始分 / 6 × 100)`。
   `≥ 75` 记为「充足」，`40–74` 记为「适中」，`< 40` 记为「可练习」。
4. **安全指数**：`100 − round((焦虑% + 回避%) / 2)`，范围 0–100。
5. **最稳的底气 / 最想补的功课**：分别取五个维度中最高与最低的一项；若五项完全相同（`balanced`），则只展示「五维均衡」，不强行指认最弱项，页面已有对应文案分支。

> 说明：四个类型在真实人群中的比例并不相等，而本测试的选项分值是围绕「日常关系反应」设计的，**不能把各类型的出现比例当作人群流行率**。请把它当作一面镜子，而不是一张标签。

## 报告里有什么

1. **总览**：类型徽章、主标题（如「先躲一步」）、核心文案、安全指数、五维关键数字、分享海报 / 复制说明书入口。
2. **依恋坐标**（`#coordinates`）：四象限 SVG（焦虑 × 回避，50% 虚线分界，当前象限高亮、「你在这里」定位）+ 两轴刻度条 + 五维能量雷达图 + 五维明细卡（每维含分数、等级与解读）。
3. **深度解读**（`#portrait`）：叙事式解读、关系里的超能力、容易卡住的地方、一句「内心独白」。
4. **成长处方**（`#growth`）：3 个可点亮的「微小练习」（勾选状态按记录分别保存在本机，圆环与文案随之变化；全部点亮有轻量反馈）+ 匹配建议（更适合与哪类人同行、需要留意什么、以及「你自己」）。
5. **相处说明书**（`#manual`）：结构化的相处 tips，可一键复制发给对方。
6. **分享海报**：Canvas 现场绘制的 1080×1440 海报，支持保存 PNG / 复制分享文案。
7. **我的记录**：历史报告列表 + 未完成测试的续答入口。

## 数据与隐私

- **没有账号、没有后端、没有统计脚本、没有外部网络请求**（字体、图标、脚本全部同源自托管）。
- 所有数据只保存在当前浏览器的 `localStorage`：

  | Key | 内容 |
  | --- | --- |
  | `xinyu.love.progress.v1` | 未完成的答题进度 `{ answers, index, updatedAt }` |
  | `xinyu.love.history.v1` | 历史记录 `[{ id, createdAt, answers }]`，最多 30 条，新记录在前 |
  | `xinyu.love.checks.v1` | 每条记录的练习点亮状态 `{ [recordId]: [bool, bool, bool] }` |

- 清除浏览器站点数据、更换设备或使用无痕模式后，记录不会跟随；「我的记录」弹窗里也写明了这一点。
- 生成海报、复制文案都在本机完成；海报不会上传到任何服务器。

## 技术架构

- **原生三件套**：HTML + CSS + JavaScript（ES6+），没有框架、没有打包器、没有 `npm` 运行期依赖。
- **Hash 路由**：`#/` 首页、`#/test` 答题、`#/result/:id` 报告；未知 hash 回退首页，记录不存在时展示「被风吹走的图鉴」缺失页。
- **多文件 IIFE 命名空间**：每个脚本挂载到 `window.XINYU`、`window.XINYU_TPL`、`window.XINYU_CHARTS`、`window.XINYU_POSTER`、`window.XINYU_OVERLAYS`、`window.XINYU_APP`，按依赖顺序 `defer` 加载，无模块打包。
- **状态**：内存单一 `state`（progress / history / checks / currentResult / pendingRevealId…），写入即持久化到 localStorage；`pendingRevealId` 保证「提交 → 过场 → 揭晓」只在当下发生一次，刷新报告页不会重放过场。
- **样式分层**：`fonts.css`（自托管字体）、`base.css`（设计令牌 + 基础组件）、`home.css`、`test.css`、`result.css`、`modals.css`；颜色、圆角、阴影、响应式断点均用 CSS 变量与 `clamp()` 管理。
- **字体**：Noto Serif SC（500/600/700）、Noto Sans SC（400–700）、Fraunces（600/700，正体与斜体）、DM Sans（500–700），由 `tests/fetch-fonts.cjs` 按项目实际用字向 Google Fonts 抓取子集并自托管（13 个 `.woff2`，约 0.8 MB）；`unicode-range` 分块懒加载。
- **图表**：四象限图与雷达图都是运行期生成的内联 SVG；海报是 Canvas 2D；插画是手写的内联 SVG（四套角色场景 + 首页卡片装饰）。
- **PWA**：`manifest.webmanifest`（standalone、主题色、3 个图标含 maskable、一个「开始测试」快捷方式）+ `sw.js`（安装时预缓存 35 项静态资源；导航请求 network-first 并回退缓存 `index.html`；静态资源 cache-first）。`sw.js` 由 `tests/build-sw.cjs` 生成，不要手改。
- **无障碍 / 动效**：语义化标题与 `aria-*`、跳转主要内容链接、原生 `<dialog>` 焦点管理、键盘答题、`:focus-visible` 样式；尊重 `prefers-reduced-motion`。
- **浏览器**：面向近两年的 Chrome / Edge / Safari / Firefox；已在 Chromium 内核的 Microsoft Edge 上完成桌面与移动端仿真实测。

## 目录结构

```text
xinyu-love-test/
├── index.html                  # 页面骨架：主视图、分析过场层、三个原生 dialog、toast、粒子层
├── manifest.webmanifest        # PWA 清单
├── sw.js                       # 生成物：Service Worker（勿手改）
├── assets/
│   ├── css/
│   │   ├── fonts.css           # 生成物：@font-face（勿手改）
│   │   ├── base.css            # 设计令牌、reset、按钮、页头/页脚品牌组件
│   │   ├── home.css            # 首页
│   │   ├── test.css            # 答题页
│   │   ├── result.css          # 报告页
│   │   └── modals.css          # 弹窗、分析过场、toast、粒子、响应式
│   ├── fonts/                  # 13 个自托管 woff2 子集
│   ├── icons/                  # favicon.svg、favicon-32、apple-touch-icon、192/512、maskable-512
│   └── js/
│       ├── data.js             # 品牌、维度、10 道题、四种类型文案与插画、score()
│       ├── charts.js           # 四象限 SVG、雷达 SVG、圆环
│       ├── views-home.js       # TPL.home / TPL.test / TPL.typeDialog 与公共 helpers
│       ├── views-result.js     # 报告上半：总览 / 依恋坐标 / 深度解读
│       ├── views-result-more.js# 报告下半：成长处方 / 相处说明书 / 结尾 / 历史 / 缺失页
│       ├── poster.js           # 1080×1440 Canvas 海报
│       ├── overlays.js         # dialog 栈、历史、类型预览、复制、海报下载
│       └── app.js              # 状态、路由、答题、键盘、揭晓、练习、SW 注册
└── tests/                      # 开发/生成脚本与自动化实测（不参与运行，也不被预缓存）
    ├── fetch-fonts.cjs         # 抓取并生成自托管字体 + fonts.css
    ├── make-icons.py           # Pillow 生成 PWA / favicon 图标
    ├── build-sw.cjs            # 扫描运行期文件生成 sw.js
    ├── deploy-pages.cjs        # 同步运行期文件到 gh-pages 分支并推送（发布线上版本）
    ├── smoke-render.cjs        # Node 端模板渲染烟雾测试
    ├── e2e.cjs                 # 真实浏览器端到端实测（desktop/mobile/reduced/offline/file）
    ├── visual-tour.cjs         # 截取四型报告各区块（视觉巡检）
    ├── visual-dialogs.cjs      # 截取首页区块与各弹窗（视觉巡检）
    ├── quick-home.cjs / quick-result.cjs  # 轻量冒烟脚本
    ├── package.json            # 仅含 playwright-core（测试用）
    ├── chars.txt / fonts-manifest.json    # 字体抓取产物记录
    ├── shots/                  # 视觉巡检截图（可删除，不会被预缓存）
    └── node_modules/           # 仅 playwright-core（测试用，不会被预缓存）
```

> `sw.js` 的预缓存清单只包含运行期文件（根目录的 `index.html`、`manifest.webmanifest` 与 `assets/` 下的 CSS / 字体 / 图标 / 脚本，共 35 项）；`README.md`、`sw.js` 自身与整个 `tests/` 目录都不会进入预缓存。

## 维护脚本

> 以下脚本都在项目根目录执行；测试脚本需要 Node 18+（开发时使用 Node 24）。

| 命令 | 作用 | 何时需要运行 |
| --- | --- | --- |
| `node tests/build-sw.cjs` | 扫描运行期静态文件，生成 `sw.js` 的 `PRECACHE` 列表与版本哈希 `VERSION` | **任何 html / css / js / 字体 / 图标 / manifest 改动之后** |
| `node tests/fetch-fonts.cjs` | 扫描页面、样式、脚本中的全部汉字与符号，按 240 字分块向 Google Fonts 请求 `text=` 子集，下载 woff2 到 `assets/fonts/` 并生成 `assets/css/fonts.css` 与 `tests/fonts-manifest.json`（需要联网） | **新增了界面文案里的新汉字之后**：先清空 `assets/fonts/` 里的旧 `.woff2`（脚本不会自动删除旧文件，分块文件名由内容哈希决定），运行本脚本后必须重新运行 `build-sw` |
| `python tests/make-icons.py` | 用 Pillow 以 4× 超采样重绘全部 PNG 图标（依赖 `Pillow`） | 修改品牌图形或图标时 |
| `node tests/smoke-render.cjs` | 在 Node 的 `vm` 中加载 `data.js` 与模板，检查四型 × 过场/揭晓、平衡样本、四型弹窗、历史空/列表/进行中、缺失页、图表与圆环中无 `undefined` / `NaN` | 修改模板或数据后快速自检 |
| `node tests/e2e.cjs` | 用本机 Edge / Chromium 做真实浏览器端到端实测（详见下节） | 发布前，或修改交互 / 样式后 |
| `node tests/deploy-pages.cjs [--dry-run]` | 把运行期文件同步到 `gh-pages` 分支并推送，触发 GitHub Pages 重新构建 | 更新线上版本时（见「部署与更新」） |

## 自动化实测

`tests/e2e.cjs` 使用 `playwright-core` 驱动本机已安装的 **Microsoft Edge**（无需额外下载浏览器）。

```bash
# 1. 启动本地静态服务
python -m http.server 8765 --bind 127.0.0.1

# 2. 安装测试依赖（仅首次）
cd tests && npm install

# 3. 运行全部或单个套件
node tests/e2e.cjs all        # 默认
node tests/e2e.cjs desktop
node tests/e2e.cjs mobile
node tests/e2e.cjs reduced
node tests/e2e.cjs offline
node tests/e2e.cjs file
```

- 默认地址 `http://127.0.0.1:8765/`，可用环境变量 `BASE_URL` 覆盖；浏览器路径可用 `EDGE_PATH` 覆盖。
- 当前结果：**本地 126 项断言全部通过**（desktop 87 / mobile 16 / reduced 4 / offline 11 / file 8）。
- 线上验证：以 `BASE_URL=https://chiyu98.github.io/xinyu-love-test/` 对 GitHub Pages 上的正式站点重跑 desktop / mobile / reduced / offline 四个套件（共 118 项，含真实 HTTPS 下的 Service Worker 接管与断网全流程）同样全部通过；`file` 套件针对本地文件，不受 `BASE_URL` 影响。

覆盖内容：

- **desktop**：首页、平滑滚动导航、字体加载、manifest 与图标、键盘答题（`1–4`、`A–D`、`←`、`Enter`、`Esc`）、自动前进、刷新续答、退出与续答入口、记录弹窗中的未完成进度、完整作答、2.5 秒分析过场与分步文案、揭晓后关闭过场与撒花、计分一致性、报告页结构与五维明细、练习点亮 / 取消 / 全亮提示 / 刷新持久化 / 圆环更新、子导航定位与滚动监听、复制说明书、海报生成 1080×1440 / 复制分享文案 / 下载 PNG（校验文件名、PNG 头与尺寸）、记录查看与删除、删除当前报告后的跳转、缺失页、未知路由回退、四个类型预览弹窗、弹窗 CTA 直接开测、复制邀请文案、全流程控制台与 4xx 监听。
- **mobile**：390×844 触屏下首页 / 答题 / 结果 / 练习 / 海报弹窗 / 记录弹窗 / 删除的全流程；无横向溢出；选项卡触控高度 ≥ 48px。
- **reduced**：`prefers-reduced-motion: reduce` 下过场缩短、不撒花、结果正确。
- **offline**：SW 接管、预缓存 35 项齐全、断网刷新首页、离线答题 + 刷新续答 + 完成测试、离线生成海报、离线刷新结果页、离线读取 manifest。
- **file**：`file://` 直接打开可用（样式、字体、答题、续答、localStorage），不注册 SW，无脚本异常。

视觉巡检脚本（可选）：`node tests/visual-tour.cjs all both all` 会把四型报告的五个区块截到 `tests/shots/`；`node tests/visual-dialogs.cjs both` 截取首页各区块与类型 / 历史 / 海报弹窗。这些均为开发辅助，`tests/shots/` 与 `tests/node_modules/` 不属于运行期资源。

## 自定义指南

- **改题目 / 选项分值**：编辑 `assets/js/data.js` 的 `QUESTIONS`。每个选项的 `a`、`v`、`f` 都是 0–3；改动后可用 `tests/smoke-render.cjs` 与 `e2e.cjs` 检查（e2e 的期望类型由 `score()` 实时计算，不写死）。
- **改类型文案**：`data.js` 的 `TYPES`（名称、标题、一句话、summary、quote、超能力 / 卡点 / 建议 / 相处 tips / 匹配建议、主题色）与 `ART`（四套 SVG 插画，注意保留 `viewBox` 与 class）。
- **改品牌色 / 字体**：`base.css` 顶部的 `:root` 变量与 `result.css` 中四型主题的 `--type-*` 变量。改完品牌色记得同步 `manifest.webmanifest` 与 `index.html` 的 `theme-color`。
- **改分享海报**：`assets/js/poster.js`（固定 1080×1440 画布，注意文字需手动换行）。
- **改完后**：如果新增了界面汉字 → `node tests/fetch-fonts.cjs`；然后 **必须** `node tests/build-sw.cjs` 重新生成 Service Worker，浏览器才会拿到新版本缓存。

## 声明

- 本测试是**心理科普与自我探索工具**，不构成心理诊断、医疗建议或治疗替代；如你正经历持续的情绪困扰或关系危机，请寻求专业心理服务。
- 首页的三条「留言」为**示例文案**，并非真实用户评价；题库、类型解读、海报插画与全部文案均为本项目原创编写。
- 字体 Noto Serif SC、Noto Sans SC、Fraunces、DM Sans 遵循 SIL Open Font License 1.1，通过 Google Fonts 抓取子集后自托管。
- 数据只存在你的浏览器里；清理站点数据或更换设备后无法恢复。
