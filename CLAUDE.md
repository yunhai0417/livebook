# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目

活页课本（Livebook）：把人教版物理、化学、数学、地理课本上能动手的插图做成 3D 互动实验。纯 vanilla JS + three.js + Vite，无框架。代码注释、界面文字、提交信息全部用中文，提交信息写清改了什么、为什么（常带反馈编号）。

仓库不带教材 PDF（版权归出版社，不能提交）；书页图片只在本地开发时生成，部署时去掉。

## 常用命令

```bash
npm install                # 部分单元测试 import three，必须先装
pip3 install pymupdf       # 渲染书页用
npm run pages              # pdf/ 里的教材 → public/books/<书>/{hi,lo}/NNN.jpg（PDF 按 tools/pdf_paths.py 放）
npm run dev                # http://127.0.0.1:5188

node --test tests/<id>.test.js      # 单个单元测试
node --test tests/*.test.js         # 全部单元测试
node tools/smoke.mjs                # 冒烟：每张活页能否打开（要开着 dev server）
node tools/smoke.mjs <id> [id…]     # 只测这几张；--changed 只测改过的（kit 改了测所有用到它的课）
node tools/qa.mjs <id> --flow --demo --shots   # 深度质检：穿模、拿得到、流程、老师演示（要开着 dev server）

./tools/deploy.sh          # 部署 Cloudflare Pages：先测改动的课和全部上线课，过了才推；--dry-run / --preview
node tools/build_offline.mjs   # 离线版单 HTML（tools/offline_data.mjs；单文件 ≤ 25 MiB）
```

截图输出在 `/tmp/lb/smoke/`、`/tmp/lbqa/`。

## 架构

入口 `src/main.js` 按 URL 三选一启动：书桌首页（`src/home/`）、打开一本书（`bootBook`）、地理世界 `/?subject=dili`（`src/world/GeoWorld.js`）。书的地址形如 `/physics/pep/grade-8-vol-2`，旧式 `?book=wuli-8x` 仍可打开；hash 深链接：`#p=23` 翻到某页、`#live=<id>` 直接打开某张活页（`src/content/index.js` 的 bookPaths 有全部书 ID）。

- `src/book/` — 3D 书：翻页动画、页贴图分级加载。书页三个来源（`PageSource.js`）：浏览器里导入的 PDF（`pdfStore.js`，只存本地）、`npm run pages` 渲染的本地图、占位页；发光热点 `Hotspots.js`。
- `src/live/LiveLayer.js` — 把插图从书页上揭下来弹出实验；`src/live/ink.js` 的 `paint / inked / hull / arrow` 是全部实验共用的画风，用它画才和其他活页一致。
- `src/lessons/<id>.js` — 一张活页一个文件，按需加载（`import.meta.glob`）。导出 `predict`（题目/选项/答案）、`need`（解锁结论的条件）、`conclusion`（课本原文+页码）、`create(ctx)` → `{ group, size, view, mount(ui), update(dt), pointer }`。地理、数学用 `flow: 'explore'`（`ask` 代替 predict）。头两行注释写课本图号和这一页要讲的事。
- `src/lessons/kit/` — 共用器材和交互：电路、光具座、化学玻璃仪器（chem.js/chemfx.js）、微观动画（microworld.js）、老师演示步骤栏（lessonbar.js）、拖拽（interact.js）、面板控件（ui.js）、读数卡……先在这里找现成的，别在活页里重造。
- `src/ui/Panel.js` — 预测/实验/结论三页面板、掀纸片、盖章。
- `src/features.js` — 功能开关：`hiddenLessons` / `hiddenBooks` 藏还没上线的活页或书（线上不可见，dev 或 `?draft` 照常显示），改好一张删一条。
- `src/content/books.json` — 生成文件，别手改：`python3 tools/gen_content.py` 从 PLAN.md + tools/bbox-overrides.json 生成。

## 加一张活页的流程

1. PLAN.md 表格加一行 → `python3 tools/find_bbox.py` 找插图位置 → 必要时改 `tools/bbox-overrides.json` → `python3 tools/gen_content.py`。
2. 新建 `src/lessons/<id>.js`（结构见上）。
3. 对照 `QUALITY.md`（一张活页“做好了”的标准）和该科的 `DESIGN-物理|化学|数学|高中地理.md` 自查；高中物理样板是 `src/lessons/newtoncart.js`。

## 质量标准（改活页前先读）

- `QUALITY.md`：知识准确第一位（结论用课本原文、数值有出处、步骤和课本一致）；数据要学生自己读、规律从学生自己的数据得出；现象在画面里看得出来，不靠面板文字；重来就回到第一次打开的样子。
- 各科 DESIGN-*.md 是该科更细的标准；`docs/reviews/` 有物理、化学的审课记录。
- 单元测试测物理模型（解析解、守恒、周期），新实验的数值规律要有测试；流程测试写进 `tests/`（参照现有的 `*.test.js`，用无浏览器的模型层接口）。

## 注意

- 构建目标降到 iOS 15 / Chrome 87（vite.config.js），别用更新的 JS 语法特性。
- 离线模式（`virtual:offline`）把所有资源打进一个 HTML，别在活页里新增网络请求。
- 部署会去掉书页图片只留封面；本地没跑过 `npm run pages` 时用 `&pages=placeholder` 看占位页效果。
