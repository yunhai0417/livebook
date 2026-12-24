import { viewport } from '../ui/viewport.js';
// 首页：一张书桌，靠里立着一面大书架（图书馆里那种木头大书架）——书的家；书桌中间空着：从架上拿一本书下来，摊在桌上读。
//   架子按学段分区（高中、初中、小学各一排，排左端立一块竖排的铜边学段牌），一排里一格归一科 × 一学段，几科就分几格（加一门学科自动分窄点）：
//   格口立着标签牌（学段、版本、几册、几张活页），格里书立放着、书脊朝外写着字（楷体书名＋小字册名），
//   格右边摆着这一科的一件东西——物理：三棱镜（一束白光进去，散开成彩虹）；
//   化学：锥形瓶（蓝色的硫酸铜溶液）；数学：圆规；地理：复古地球仪（球面就是地理世界那颗地球，按此刻真实的太阳分昼夜）；生物：学生显微镜。
//   还没书的学段整排放一块“分组卡”占位（淡色虚线轮廓 + 一排类型小签，“暂无书籍 · 即将上架”，不摆装饰道具）。最下面一长排是实验区，按实验类型（实验①②、探究①②、观察、测量、活动、其他）分八小格；
//   每张活页是一本站着的小书（书脊朝外：这科的颜色打底、顶上一道类型色带、竖排楷体活页标题），一格里装不下就前后两排，后排垫一级木台阶——两排都露脸；
//   格口的标签牌带类型的墨线小图（烧瓶、放大镜、眼睛、尺子、齿轮、书签）——图标 + 文案，一眼认出这一类。
// 两级看：全景看整面架子；点一格推近看格里的书（书脊上的字这时才看得清）。指着一本书它会抬起一点，旁边浮出小纸条（哪一册、翻到哪、活页做了几张）；
//   点一本书：它先从架上抽出来、翻个身停在格口外头，封面正对镜头（翻面预览，像拿在手里轻轻晃；纸条这时候说“再点一下拿到书桌看”）；
//   再点它，才飞下来落在书桌中间，变成书里那本书（封面在飞来的路上换高清的）；点别处就倒着塞回那一排。从书里回来：书先合上，换页面时拿书里最后一帧盖着，
//   这边画好了再揭开，书飞回架上自己那格。
//   地理：点哪个学段格的地球仪，球就从那个格飞起来——屋里的窗光暗下去、变成夜空，球越来越大，正好飞到地理世界里地球的位置和朝向，换页面时两个叠在一起；
//   从地理世界回来倒着放：地球落回起飞的那个学段格，屋里的光再亮起来。
// 光：傍晚的太阳从左后方的窗户斜照进来，窗格的影子落在架子的背板和层板上，光里飘着一点浮尘。物理那束白光就是这窗光。
// 屏幕上还有：继续上次 / 接着学（两张便签）、搜一节课或一张活页、活页总览。
import { feedbackButton, githubButton } from '../ui/community.js';
import * as THREE from 'three';
import { getBook, bookList, bookHref, getManifest, fileUrl, OFFLINE } from '../content/index.js';
import { offlineButton } from './offlinePack.js';
import { FEATURES } from '../features.js';
import { stamps, h } from '../ui/Panel.js';
import { tag, updateTags } from '../ui/tags.js';
import { progress, bookmark } from './progress.js';
import { paint, inked, hull, glassEdge } from '../live/ink.js';
import { glass2, water2 } from '../lessons/kit/chemfx.js';
import { earthCircle, preloadWorld, WORLD_SETTLE } from '../world/GeoWorld.js';
import { earthMaps } from '../live/WorldEarth.js';
import { subsolar } from '../live/WorldEarth.js';
import { ll2v } from '../lessons/kit/plates.js';
import { ANCHORS } from '../lessons/kit/atlas.js';
import reliefUrl from '../lessons/data/earth_relief.jpg';
import nightUrl from '../lessons/data/earth_night.jpg';

const BOOK_H = 0.6;                // 书立放着的高；书里那本书高 2（Book.js），拿到书桌中间时放大过去
const LEAF_T = 0.0017;             // 书里每张纸的厚度（同 Book.js）：按页数有厚有薄
// ---- 书架（立在书桌靠里那一头；书桌中间 z = 0 还是拿书下来摊开读的地方） ----
const SHELF = { w: 6.6, h: 2.96, backZ: -2.62, depth: 0.52, t: 0.03 };   // 宽、高、背板（后面）、进深、板厚
const MOUTH = SHELF.backZ + SHELF.depth;        // 格口（书脊、标签牌都朝着这一面）
const BOOK_Z = -0.06;                          // 站着的书：书脊都对齐在格口里这条线上（像真书架）；格子深度不够放的书才往前挪（见 u.shelf.z）
const LEAF_H = 0.3, LEAF_W = LEAF_H * 0.72;    // 实验格里的一本活页小书：站着的高和页宽（比课本矮小一截，一格里前后两排踏步摆）
const LEAF_STEP = 0.3;                         // 后排小书垫的那级木台阶的高：后排书头高出前排一截，13° 俯角也看得见两排
const EXP_COLORS = { 实验: '#E8833A', 探究: '#2f7bb5', 观察: '#6a58b0', 测量: '#2f8f7a', 活动: '#a5852f', 其他: '#8a7a5a' };          // 实验格标签牌顶条、小书书脊色带和图标的色：一眼扫得出是哪一类（实验橙是规范定的类型功能色）
// ---- 《书架卡片样式规范》的文字 / 纸色 token：全架的标签牌、卡片都用这几个，不再零碎配色 ----
const INK = { text: '#2B2622', sub: '#6E6359', faint: '#A99E93', border: '#E7DDD0', paper: '#FBF7F0' };          // 主标题、副信息、占位提示（即将上架）、描边、米白纸底
const soften = (hex, k = 0.85) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };          // 学科 / 类型色的浅色（soft）：类型标签胶囊的底
const pillPath = (g, x, y, w, h) => { const r = h / 2; g.beginPath(); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2); g.closePath(); };          // 胶囊（iOS 15 的 canvas 没有 roundRect，自己画）
// ---- 学段三排（每排一学段，排里按学科动态分格）+ 底下一长条实验区 ----
const LEVELS = ['高中', '初中', '小学'];          // 从上到下
const ROW_HS = { y: 2.2, h: 0.69 }, ROW_CZ = { y: 1.47, h: 0.69 }, ROW_XX = { y: 0.75, h: 0.69 };    // 高中、初中、小学排；格子的高 = 书（0.6）+ 牌
const ROW_C = { y: 0.04, h: 0.68 };                  // 实验区：一长排，高和学段排一样（八小格，每格一类活页小书）
const CELL_X0 = -(SHELF.w / 2) + 0.36, CELL_X1 = SHELF.w / 2 - 0.12;    // 学段排的内容区：左边让 0.36 给学段牌
const TAG_X = CELL_X0 - 0.16;                    // 学段牌立的位置（排左端格口）
const EXP_N = 8, EXP_CW = SHELF.w / EXP_N;       // 实验区八小格正好铺满整条（每格 0.825：标签牌 + 两排小书）
// 书立起来的朝向：躺放时封面在 +y、书脊在 -x 面（书头朝 -z）；转成书脊朝观众（+z）、书头朝上（+y）、封面朝右（+x）
const Q_STAND = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, -Math.PI / 2, 'XYZ'));
const Q_SPINE = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2, 'ZYX'));    // 书脊那条小平面：贴在躺放盒子的 -x 面外侧
const THING_S = 1.1;               // 格里那件东西放大一点（下面按真实大小做的），和书的大小相称
const BOOK_ELEV = THREE.MathUtils.degToRad(64);      // 书里合上的书：镜头俯角（同 main.js 的 bookShot）
const D2R = Math.PI / 180, Y = new THREE.Vector3(0, 1, 0);
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a, b) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

/** enterBook(id, handoff)：在同一个舞台上打开那本书（main.js 的 bootBook）；enterWorld(focus)：在同一个舞台上打开地理世界；没有就换页面 */
export async function bootHome(stage, { enterBook = null, enterWorld = null } = {}) {
  // 旧链接 /#live=convex：找到那张活页所在的书，直接打开
  const q = new URLSearchParams(location.hash.slice(1));
  if (q.has('live')) {
    const b = bookList().find((x) => getBook(x.id).lessons[q.get('live')]);
    if (b) { location.replace(`${bookHref(b.id)}${location.hash}`); return; }
  }
  document.body.classList.add('home');
  stage.enableTilt();          // 手机：跟着手机的倾斜轻轻转一点
  document.title = '神奇书架';
  const books = bookList();          // 全上架：还没做好活页的书照常摆着（占位封面、翻书流程都现成）
  const manifests = Object.fromEntries(await Promise.all(books.map(async (b) => [b.id, await getManifest(b.id)])));
  // 有没有书页图片（只在开发时用；线上只放封面，缓存里留着的旧图也不用）：没有的话，活页总览里的缩略图只写图号
  const pagesOk = Object.fromEntries(await Promise.all(books.map(async (b) => { if (OFFLINE || !import.meta.env.DEV) return [b.id, false]; try { const r = await fetch(`${getBook(b.id).base}lo/001.jpg`, { method: 'HEAD' }); return [b.id, r.ok && (r.headers.get('content-type') || '').startsWith('image/')]; } catch (e) { return [b.id, false]; } })));
  const loader = new THREE.TextureLoader();

  // ---- 科目（同一科不同版本分开放）：一格 = 一科 × 一学段，学段排里按学科动态分格 ----
  const subjects = [];
  for (const b of books) {
    let s = subjects.find((x) => x.name === b.subject && x.publisher === b.publisher);
    if (!s) subjects.push((s = { name: b.subject, publisher: b.publisher, color: b.color, books: [] }));
    s.books.push(b);
  }
  for (const s of subjects) s.leaves = s.books.reduce((m, b) => m + Object.keys(getBook(b.id).lessons).length, 0);
  // 学段看册名：一~六年级 → 小学，七~九年级 → 初中，必修/选择性必修 → 高中；别的写法兜底到高中
  const levelOf = (b) => (/必修/.test(b.vol) ? '高中' : /年级/.test(b.vol) ? ('一二三四五六'.includes(b.vol[0]) ? '小学' : '初中') : '高中');
  const named = ['物理', '化学', '生物', '数学', '地理'];          // 排位顺序；别的科接着排
  const order = (list) => named.map((n) => list.find((s) => s.name === n)).filter(Boolean).concat(list.filter((s) => !named.includes(s.name)));

  // ---- 格子：高中、初中、小学各一排（排左端立学段牌），最下面实验区（先立好家具，卡片下一步放） ----
  const cells = [];
  for (const lv of LEVELS) {
    const row = lv === '高中' ? ROW_HS : lv === '初中' ? ROW_CZ : ROW_XX;
    const list = order(subjects.filter((s) => s.books.some((b) => levelOf(b) === lv)));
    if (!list.length) {          // 这个学段还没书：整排一块“即将上架”的占位格（书一上架自动铺开）
      cells.push({ kind: 'soon', level: lv, row, cx: (CELL_X0 + CELL_X1) / 2, x0: CELL_X0, x1: CELL_X1, y0: row.y, y1: row.y + row.h });
      continue;
    }
    const cw = (CELL_X1 - CELL_X0) / list.length;          // 排里几科就分几格：加一门学科，格窄一点，都还放得下
    list.forEach((s, i) => {
      const x0 = CELL_X0 + i * cw;
      const c = { kind: 'subject', subject: s, level: lv, row, cw, cx: x0 + cw / 2, x0, x1: x0 + cw, y0: row.y, y1: row.y + row.h, books: s.books.filter((b) => levelOf(b) === lv) };
      c.leaves = c.books.reduce((m, b) => m + Object.keys(getBook(b.id).lessons).length, 0);
      cells.push(c);
    });
  }
  const expCells = [];          // 实验区一长排八小格（整高，和学段排一样高；这一步先建格子，小书下一步放）
  for (let col = 0; col < EXP_N; col++) expCells.push({ kind: 'exp', col, row: 0, y0: ROW_C.y, y1: ROW_C.y + ROW_C.h, cx: -SHELF.w / 2 + EXP_CW * (col + 0.5), x0: -SHELF.w / 2 + EXP_CW * col, x1: -SHELF.w / 2 + EXP_CW * (col + 1) });
  const tallDesk = () => viewport.width / viewport.height < 0.75;
  let tall = tallDesk();          // 手机竖着拿：镜头抬高一点往下看书架

  const group = new THREE.Group();
  stage.scene.add(group);
  shelfFurniture(group, cells, expCells);          // 架子：背板、两侧板、层板、隔板（程序画的木纹；层板隔板按格子来）
  const mood = windowLight(stage, new THREE.Vector3(0, 1.2, MOUTH - 0.35));
  let moodK = 1, moodT = 1, moodRate = 1;          // 1：窗光（首页）… 0：书里白天的光
  document.body.classList.add('mood');

  // ---- 每一格：格口的标签牌（层板前沿，往后仰着）、格里那件东西；书立放着、书脊朝外写着字 ----
  const items = [];
  for (const c of cells) {
    const root = (c.root = new THREE.Group());
    root.position.set(c.cx, c.y0, MOUTH);
    group.add(root);
    if (c.kind === 'subject') {
      const s = c.subject;
      c.card = cellLabel({ name: s.name, color: s.color, sub: `${c.level} · ${s.publisher} · ${c.books.length} 册 · ${c.leaves} 张活页`, hint: s.name === '地理' ? '点一下 · 看课本 · 地球仪进地理世界' : '点一下 · 推近看书' });
      c.card.position.set(0, 0, 0.03); c.card.rotation.y = (hash(c.cx, 5) - 0.5) * 0.06; root.add(c.card);
      c.hot = 0;
      c.thing = s.name === '物理' ? prismThing() : s.name === '化学' ? flaskThing() : s.name === '地理' ? deskGlobe() : s.name === '数学' ? compassThing() : s.name === '生物' ? microscopeThing() : null;
      if (c.thing) { c.thing.position.set(c.cw / 2 - 0.28, 0, -0.24); c.thing.scale.setScalar(THING_S); root.add(c.thing); }
      // 格里书怎么排：这一学段的几册居中、一本挨一本微微错开；书脊都排在离格口一点点的那个面上（和真书架一样）
      const thick = (b) => Math.max(0.018, ((Math.floor(manifests[b.id].pageCount / 2) + 1) * LEAF_T * BOOK_H) / 2);
      const bs = c.books;
      const w = bs.reduce((m, b) => m + thick(b), 0) + (bs.length - 1) * 0.01;
      let acc = -w / 2;
      let j = 0;
      for (const b of bs) {
        const man = manifests[b.id], T = thick(b), W = (BOOK_H * man.pageSize[0]) / man.pageSize[1];
        const g = new THREE.Group();
        // 封面：书架上只看得见书脊，先不下载；推近这一格了才贴 mid 的，拿起来再换高清（hiCover）。离线版封面本来就缩过，直接上高清
        const base = getBook(b.id).base, hiUrl = fileUrl(`${base}hi/000.jpg`);
        const tex = (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
        const face = new THREE.MeshLambertMaterial({ color: b.side });
        const u = g.userData;
        u.hiCover = () => {
          if (u.coverHi) return; u.coverHi = true;
          const t = tex(loader.load(hiUrl, () => { const old = face.map; face.map = t; face.needsUpdate = true; if (old && old !== t) old.dispose(); u.coverReady = u.coverHiReady = true; }));
        };
        u.midCover = () => {
          if (u.coverReady) return;
          if (OFFLINE) return u.hiCover();
          const t = tex(loader.load(fileUrl(`${base}mid/000.jpg`), () => { if (!u.coverHi) { face.map = t; face.needsUpdate = true; u.coverReady = true; } }, undefined, () => u.hiCover()));
        };
        const pages = new THREE.MeshLambertMaterial({ color: 0xf1ebde });
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(W, T, BOOK_H), [pages, new THREE.MeshLambertMaterial({ color: b.side }), face, new THREE.MeshLambertMaterial({ color: b.side }), pages, pages]);   // 封面在 +y、书脊在 -x 面（立起来后朝着观众）
        mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); group.add(g);
        const sTex = tex(spineTexture(b, T));
        const spine = new THREE.Mesh(new THREE.PlaneGeometry(T, BOOK_H), new THREE.MeshLambertMaterial({ map: sTex, emissive: 0xffffff, emissiveMap: sTex, emissiveIntensity: 0.14 }));
        spine.quaternion.copy(Q_SPINE); spine.position.set(-W / 2 - 0.0008, 0, 0); g.add(spine);          // 书脊那条小面：贴在盒子 -x 面外侧，楷体写着书名、册名
        if (bookmark.get(b.id)) {          // 翻过的书：书脊下端露出一截红书签带
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.0012, 0.05), new THREE.MeshLambertMaterial({ color: 0xb8322c }));
          rib.position.set(-W / 2 - 0.004, 0, BOOK_H / 2 - 0.1); rib.castShadow = true; g.add(rib);
        }
        const r1 = hash(j, c.cx + 3);
        u.shelf = { x: c.cx + acc + T / 2 + (r1 - 0.5) * 0.006, z: Math.max(MOUTH + BOOK_Z - W / 2, SHELF.backZ + SHELF.t + 0.01 + W / 2), yaw: (r1 - 0.5) * 0.05 };          // 书脊对齐格口里那条线；书太深放不下才整本往前挪，书尾不穿背板
        u.qStand = new THREE.Quaternion().setFromAxisAngle(Y, u.shelf.yaw).multiply(Q_STAND);
        Object.assign(u, { id: b.id, b, s, cell: c, mesh, spine, W, T, j, coverReady: false, coverHiReady: false, coverHi: false, mode: 'cell', k: 0, from: null, to: null, sv: 2 / BOOK_H, hv: 0 });
        acc += T + 0.01;
        items.push(g);
        j++;
      }
    } else if (c.kind === 'soon') {          // 学段还没书：整排放一块“分组卡”占位（规范④空状态：淡色虚线轮廓，不摆装饰道具），格口照旧立一块灰调标签牌；点一下也推近
      c.card = cellLabel({ name: c.level, color: INK.faint, sub: '暂无书籍', hint: '即将上架', muted: true });
      c.card.scale.setScalar(1.5); c.card.position.set(0, 0, 0.03); root.add(c.card);
      c.hot = 0;          // tick 里 hover 亮牌要用（不设的话 NaN，整张牌渲成黑的）
      c.group = soonCard();
      c.group.position.set(0, 0.09, -0.26); root.add(c.group);          // 抬一点：格口那块牌（1.5 倍大）从上往下看会压到卡的下缘，抬起来让底部那排类型小签躲开牌顶
    }
  }
  // 学段牌：每排左端一块竖排的铜边木牌（高中 / 初中 / 小学），像图书馆架子上的分区牌
  for (const lv of LEVELS) {
    const row = lv === '高中' ? ROW_HS : lv === '初中' ? ROW_CZ : ROW_XX;
    const plate = levelPlate(lv);
    plate.position.set(TAG_X, row.y, MOUTH - 0.03);
    group.add(plate);
  }
  // ---- 每格格口一块看不见的“门板”：书和书之间的空处、牌子上面的空处也算指到、点到这一格（不然初中高中两组书中间那一块点不动） ----
  const doorMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  for (const c of [...cells, ...expCells]) {
    const door = new THREE.Mesh(new THREE.PlaneGeometry(c.x1 - c.x0, c.y1 - c.y0), doorMat);
    door.position.set(c.cx, (c.y0 + c.y1) / 2, MOUTH - 0.002);
    door.userData.door = true;
    group.add(door);
    c.door = door;
  }

  // ---- 实验区：一张活页一本站着的小书（书脊朝外，和上面的课本一个样式，小一号）；点小书直接翻开书里那一张（#live= 深链）----
  //   按课本栏目标记（stampText）分格：实验×2 探究×2 观察 测量 活动 其他；还没写标记的先进"其他"，以后写了就归位。
  const MINOR = ['活动', '实验活动', '演示', '推理', '估测', '验证', '比较', '制作', '调试', '阅读', '剖面'];
  const buckets = { 实验: [], 探究: [], 观察: [], 测量: [], 活动: [], 其他: [] };
  for (const b of books) for (const [id, L] of Object.entries(getBook(b.id).lessons)) {
    const s = L.stamp;
    buckets[!s ? '其他' : s === '实验' || s === '实验活动' ? '实验' : s === '探究' ? '探究' : s === '观察' ? '观察' : s === '测量' ? '测量' : MINOR.includes(s) ? '活动' : '其他'].push({ id, title: L.title, fig: L.fig, b });
  }
  for (const n of ['实验', '探究']) { const h = Math.ceil(buckets[n].length / 2); buckets[n + '①'] = buckets[n].slice(0, h); buckets[n + '②'] = buckets[n].slice(h); }          // 这两类最多：各拆两格
  const DRAWERS = ['实验①', '实验②', '探究①', '探究②', '观察', '测量', '活动', '其他'];          // expCells 的顺序：从左到右，大的类型在前
  const cardItems = [];
  expCells.forEach((c, i) => {
    const list = buckets[DRAWERS[i]];
    c.stampName = DRAWERS[i].replace(/[①②]/, '');
    c.n = list.length;
    c.card = expLabel(c.stampName, list.length);
    c.card.userData.exp = c;          // 全景悬停时浮出的纸条也用它（slipOf 认这个）
    c.card.position.set(c.cx, c.y0, MOUTH - 0.042);          // 标签牌立在格口正中，和科目格一个样
    group.add(c.card);
    const per = Math.ceil(list.length / (list.length > 23 ? 2 : 1));          // 一排放得下就一排（小书最宽 0.06）；放不下前后两排踏步
    const pitch = Math.min(0.062, (c.x1 - c.x0 - 0.1) / per);          // 一本的位宽（书厚 + 缝）
    const T = Math.max(0.02, pitch - 0.007);
    if (list.length > per) {          // 后排垫一级木台阶：书头高出前排一截，13° 俯角也看得见两排（像展示架）
      const stp = new THREE.Mesh(new THREE.BoxGeometry(c.x1 - c.x0 - 0.05, LEAF_STEP, LEAF_W + 0.03), woodMat(0xe4d6bf));
      stp.position.set(c.cx, c.y0 + LEAF_STEP / 2, SHELF.backZ + SHELF.t + 0.01 + (LEAF_W + 0.03) / 2);
      stp.castShadow = stp.receiveShadow = true; group.add(stp);
    }
    list.forEach((L, k) => {
      const r = Math.floor(k / per), j = k - r * per, n = Math.min(per, list.length - r * per);          // 后排短半截：照旧居中
      const g = leafBook(L, T, c.stampName);
      const y = c.y0 + r * LEAF_STEP + LEAF_H / 2;
      const z = r ? SHELF.backZ + SHELF.t + 0.01 + LEAF_W / 2 : Math.max(MOUTH + BOOK_Z - LEAF_W / 2, SHELF.backZ + SHELF.t + 0.01 + LEAF_W / 2);          // 前排书脊对齐格口那条线；后排贴着背板
      g.position.set(c.cx - (n * pitch) / 2 + j * pitch + pitch / 2 + (hash(k, c.cx) - 0.5) * 0.004, y, z);
      g.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(Y, (hash(k, c.cx + 7) - 0.5) * 0.05).multiply(Q_STAND));          // 站着、书脊朝外，微微歪那一点和书一个样
      Object.assign(g.userData, { cell: c, y });
      group.add(g); cardItems.push(g);
    });
  });

  // 地理的格（初中、高中各一个）：进世界时球从点的那格起飞（记在 sessionStorage）；从世界回来落回那格，没记就落第一个
  let geoLevel = null; try { geoLevel = sessionStorage.getItem('livebook.geoLevel'); } catch { /* 隐私模式 */ }
  const geoCell = cells.find((c) => c.subject?.name === '地理' && c.level === geoLevel) || cells.find((c) => c.subject?.name === '地理');
  // ---- 每本书该在哪（都在书桌的世界坐标里说）----
  // 架上：立着，书脊朝观众（每本的朝向在摆格子时就算好，一个四元数连歪的那一点都算进去）；
  // 书桌中间：躺下封面朝上——和书里那本书一开始的样子一模一样（拿过去交接的就是这一帧）
  const Q_ID = new THREE.Quaternion();
  const shelfPose = (g) => { const u = g.userData; return { p: new THREE.Vector3(u.shelf.x, u.cell.y0 + BOOK_H / 2, u.shelf.z), yaw: 0, sc: 1, q: u.qStand }; };
  const deskPose = (g) => { const u = g.userData; return { p: new THREE.Vector3((u.W * u.sv) / 2, (u.T * u.sv) / 2, 0), yaw: 0, sc: u.sv }; };
  // 翻面预览的姿势：书从架上抽出来、翻个身举在格口前面偏下（像从架前把书拿到胸前），封面正对镜头、往镜头那边仰一点（俯角的 0.9 倍）——借 mawise 书架的抽出/翻面状态机：
  //   先抽出来再转身（转身排在这一路的后面），书角才不会扫到旁边书；塞回去时倒过来：先转回去、再进格。
  //   举得偏下是必须的：翻开的书比书脊宽一个量级（封面 0.42 vs 书脊 0.03），停在排中间会把邻座几本书脊全挡住、换书没法点；
  //   举低了身后整排书脊和牌都露出来，竖屏俯角大、镜头下移更多，得举得更低才行（手里这本下沿探出格口一截）。
  const previewPose = (g) => {
    const u = g.userData, c = u.cell, el = THREE.MathUtils.degToRad(tall ? 42 : 13) * 0.9;
    return {
      p: new THREE.Vector3(u.shelf.x, c.y0 + (tall ? 0 : 0.12), MOUTH + 0.1),          // x 就用书架上原位（mawise 也是从槽里直着抽出来）：往格心挪会把邻座的书整个挡住
      yaw: 0, sc: 1,
      //   欧拉顺序用 'XYZ'：先绕 Y 转身、再绕（转身后的）世界 X 仰起来——用 'YXZ' 的话俯仰会先于转身作用，绕到书脊轴上去变成歪斜，
      //   桌面俯角小（11.7°）看不大出来，竖屏 37.8° 整本书就斜成平行四边形、封面文字看不清了。
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-el, u.shelf.yaw - Math.PI / 2, 0, 'XYZ')).multiply(Q_STAND),
    };
  };
  // 地球仪的球在屏幕上的圆（圆心 cx、cy，半径 r，像素）：沿镜头的射线往里 D 远，球放到正好那么大——去地理世界的终点、从那边回来的起点
  const ballAt = (C, B, D = 2.4) => {
    const cam = stage.camera; ndc.set((C.cx / viewport.width) * 2 - 1, -(C.cy / viewport.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    const Rw = D * Math.sin(Math.atan((C.r / (viewport.height / 2)) * Math.tan((cam.fov * D2R) / 2)));
    return { p: ray.ray.origin.clone().addScaledVector(ray.ray.direction, D), sc: Rw / B.R };
  };
  // 地理世界一打开时地球哪一面朝着镜头：那本书第一面插在具体地方的旗的经度（同 GeoWorld 的算法）；没有就用别的地理书的，再没有就 105°E
  const worldLon0 = (focus) => {
    const firstPlace = (bid) => { for (const sp of getBook(bid).spots) { const a = ANCHORS[sp.lesson]; if (a?.kind === 'place') return a.pins[0].lon; } return null; };
    return firstPlace(focus) ?? books.filter((b) => b.subject === '地理').map((b) => firstPlace(b.id)).find((x) => x != null) ?? 105;
  };
  const cellCenter = (c) => new THREE.Vector3(c.cx, c.y0 + (c.y1 - c.y0) / 2, MOUTH - 0.28);          // 一格的正中（窗光挪过去照它）
  // 在两个位置之间：路上转过去（立着 ↔ 躺下）。放回架上：先缩小再挪过去（不然又大又近的书迎着镜头冲过来）
  //   翻面预览这一路（preview 出 / shelve 回）：中途先抽出到格口外头（z 加一道弧）、转身排在后面——转身时书角扫得开，才不会剐到旁边书
  const lerpPose = (A, B, k, kind) => {
    const e = ease(k);
    const pull = kind === 'preview' || kind === 'shelve';
    const rq = pull ? ease(clamp01((k - (kind === 'preview' ? 0.35 : 0.25)) / (kind === 'preview' ? 0.65 : 0.55))) : e;
    const p = A.p.clone().lerp(B.p, e);
    const hop = kind === 'todesk' ? 0.24 : pull ? 0 : Math.min(0.15, A.p.distanceTo(B.p) * 0.06);          // back 的那道弧按路程缩一点：书桌回来照旧，从格口挪半步就别跳了
    p.y = A.p.y + (B.p.y - A.p.y) * e + Math.sin(Math.PI * k) * hop;
    if (pull) p.z += Math.sin(Math.PI * k) * 0.5;
    const sk = kind === 'back' ? 1 - Math.pow(1 - k, 3) : pull ? rq : e;
    const out = { p, yaw: 0, sc: A.sc + (B.sc - A.sc) * sk };
    if (A.q || B.q) out.q = (A.q || Q_ID).clone().slerp(B.q || Q_ID, kind === 'back' ? sk : rq);          // 转的那一路跟着缩放的路走：放回去时快到了才躺立过来
    else out.yaw = A.yaw + (B.yaw - A.yaw) * e;
    return out;
  };
  const place = (g, P) => {
    g.position.copy(P.p);
    if (P.q) g.quaternion.copy(P.q);
    else g.rotation.set(0, P.yaw, 0);
    g.scale.setScalar(P.sc);
  };
  const move = (g, to, kind) => { const u = g.userData; u.from = { p: g.position.clone(), yaw: g.rotation.y, sc: g.scale.x, q: g.quaternion.equals(Q_ID) ? null : g.quaternion.clone() }; u.to = to; u.mode = kind; u.k = 0; };
  items.forEach((g) => place(g, shelfPose(g)));

  // ---- 屏幕上的东西（都做成纸） ----
  const saved = JSON.parse(localStorage.getItem('livebook.last') || 'null');
  const last = books.some((b) => b.id === saved?.book) ? saved : null;
  const next = nextLesson(books, last);
  const backBtn = h('button', { class: 'paper-btn', hidden: true, onclick: () => closeCell() }, '‹ 书架全景');
  const ui = h('div', { id: 'home' },
    h('header', { class: 'home-top' },
      h('div', { class: 'home-brand' }, h('b', {}, '神奇书架'), h('span', {}, '活页课本')),
      h('div', { class: 'home-find' }, searchBox(books, manifests),          // 找内容的放一起：搜索框，下面是活页总览
        h('button', { class: 'home-link home-overview', onclick: () => openOverview(books, manifests, subjects, pagesOk) }, '⊞ 活页总览'))),
    h('section', { class: 'home-notes' },
      last ? h('a', { class: 'note-card', href: bookHref(last.book) + (last.lesson ? `#live=${last.lesson}` : `#p=${last.page || 0}`) }, h('small', {}, '继续上次'), h('b', {}, last.title), h('span', {}, last.where)) : null,
      next ? h('a', { class: 'note-card next', href: next.href }, h('small', {}, last ? '接着学' : '从这里开始'), h('b', {}, next.title), h('span', {}, next.where)) : null),
    h('footer', { class: 'home-foot' }, backBtn),          // 推近一格时的“‹ 书架全景”
    homeLine(          // 左下角一行浅色小字：作者小签（指着出二维码）· 反馈与建议 · GitHub · 下载离线版（作者 2026-11-10：首页各种按钮太乱，收成一行）
      authorCard(),
      h('a', { class: 'home-link', href: 'https://derekfuture.club/', target: '_blank', rel: 'noopener', title: '德里克未来：作者主页和联系方式（新窗口）' }, '联系我'),          // 作者 2026-11-13：主站 derekfuture.club 也是联系方式；交流群、微信都放在那边，公众号里不放（导流规范）
      feedbackButton(), githubButton(),
      !OFFLINE && (FEATURES.offline || import.meta.env.DEV) ? offlineButton({ link: true }) : null,          // 开关在 src/features.js；离线版里不用再下载
      OFFLINE ? h('a', { class: 'home-link', href: 'https://livebook.derekfuture.club/', target: '_blank', rel: 'noopener' }, '联网后可回网站下载新版') : null));
  document.body.append(ui);
  document.querySelector('#loader')?.classList.add('done');

  // ---- 机位：把要看的东西（几个点）放进屏幕上空出来的那块（上面是标题和搜索框，右边是便签，下面是按钮），尽量大 ----
  let open = null, leaving = null, hoverSc = null, hoverB = null, hoverT = null, other = null, hoverC = null, hoverE = null, preview = null;
  const frame = (pts, el, { bottom = 76, minDist = 0, center = false } = {}) => {          // 下面只剩左下角一行小字：给桌上的几科多留点地方
    const ph = viewport.width <= 760, top = ui.querySelector('.home-top')?.getBoundingClientRect();
    const rect = { l: ph ? 8 : 56, r: viewport.width - (ph ? 8 : 56), t: ph && top ? top.bottom + 14 : 150, b: viewport.height - bottom };          // 手机：左右几乎贴边、从标题栏下面开始，桌上的几摞书尽量大、好点
    if (viewport.landscape) {
      rect.l = top.left + 28 * viewport.scale;
      rect.r = top.right - 28 * viewport.scale;
      rect.t = top.bottom + 10 * viewport.scale;
      rect.b = viewport.height - bottom * viewport.scale;
    }
    const nb = ui.querySelector('.home-notes')?.getBoundingClientRect();          // 便签在右边一列（宽屏）或下面一行（4:3）：让开
    if (nb && nb.height > 0) { if (nb.left > viewport.width * 0.5) rect.r = nb.left - 36 * viewport.scale; else rect.b = Math.min(rect.b, nb.top - 24); }
    const cam = new THREE.PerspectiveCamera(stage.camera.fov, viewport.width / viewport.height, 0.02, 60);
    const dir = new THREE.Vector3(0, Math.sin(el), Math.cos(el)), target = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(pts.length);
    const L = (rect.l / viewport.width) * 2 - 1, R = (rect.r / viewport.width) * 2 - 1, T = 1 - (rect.t / viewport.height) * 2, B = 1 - (rect.b / viewport.height) * 2;
    const cx = center ? 0 : (L + R) / 2;
    const right = new THREE.Vector3(), up = new THREE.Vector3(), v = new THREE.Vector3();
    let dist = Math.max(6, minDist);
    for (let it = 0; it < 40; it++) {
      cam.position.copy(target).addScaledVector(dir, dist); cam.lookAt(target); cam.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of pts) { v.copy(p).project(cam); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      const hh = dist * Math.tan((cam.fov * D2R) / 2);
      right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
      target.addScaledVector(right, ((x0 + x1) / 2 - cx) * hh * cam.aspect * 0.7).addScaledVector(up, ((y0 + y1) / 2 - (T + B) / 2) * hh * 0.7);
      dist = Math.max(minDist, dist * (1 + (Math.max((x1 - x0) / (R - L), (y1 - y0) / (T - B)) - 1) * 0.7));
    }
    return { target, dir, dist };
  };
  // 全景：整面架子；推近一格：那一格的八个角。几块层板、隔板挡不着——俯角小，正着看进去
  const boxPts = (x0, x1, y0, y1, z0 = SHELF.backZ, z1 = MOUTH + 0.04) => {
    const pts = [];
    for (const z of [z0, z1]) for (const y of [y0, y1]) for (const x of [x0, x1]) pts.push(new THREE.Vector3(x, y, z));
    return pts;
  };
  const homeShot = (instant = false) => {
    stage.cameraOffsetX = 0;
    stage.shot({ ...frame(boxPts(-SHELF.w / 2, SHELF.w / 2, 0, SHELF.h), THREE.MathUtils.degToRad(tall ? 45 : 16), { bottom: tall ? 76 : 112, minDist: 6.5 }), instant, minEl: 0.05 });          // 底部多留一截：宽矮窗口里下排抽屉离左下角那行链接太近（反馈截图实测只有 38px），页脚得喘口气；竖屏那一行会藏短，照旧
  };
  const cellShot = (c, instant = false) => {
    stage.cameraOffsetX = 0;
    const soon = c.kind === 'soon';          // 小学那排整排 6 米宽：框中间占位卡那一小段就够，全框的话“即将上架”几个字小得看不见
    const el = THREE.MathUtils.degToRad(tall ? 42 : 13);          // 实验格和科目格一个看法：小书站着、后排垫了台阶，不用抬镜头也看得见
    stage.shot({ ...frame(boxPts(soon ? c.cx - 1.7 : c.x0, soon ? c.cx + 1.7 : c.x1, c.y0, c.y1, SHELF.backZ, MOUTH + 0.03), el, { bottom: 120 }), instant, minEl: 0.05 });
  };
  const previewShot = (c, g, instant = false) => {          // 拿着一本书翻面预览：镜头退半步，把抽出来的这本和它头顶的纸条也框进来
    const P = previewPose(g), hh = (BOOK_H / 2) * P.sc + 0.12;
    const pts = [...boxPts(c.x0, c.x1, c.y0, c.y1)];
    for (const z of [P.p.z - 0.06, P.p.z + 0.06]) for (const y of [P.p.y - hh, P.p.y + hh]) for (const x of [P.p.x - 0.26, P.p.x + 0.26]) pts.push(new THREE.Vector3(x, y, z));
    stage.cameraOffsetX = 0;
    stage.shot({ ...frame(pts, THREE.MathUtils.degToRad(tall ? 42 : 13), { bottom: 120 }), instant, minEl: 0.05 });
  };
  const deskShot = (u, instant = false) => { stage.cameraOffsetX = 0; const Wv = u.W * u.sv; stage.shot({ target: new THREE.Vector3(Wv / 2, 0, 0.06), dir: new THREE.Vector3(0, Math.sin(BOOK_ELEV), Math.cos(BOOK_ELEV)), dist: stage.fitDistance(Wv * 1.25, 2 * 1.2, 1.04), instant }); };

  // 摊开的书下面一张小纸条：哪一册、翻到哪、活页做了几张；点它也能打开这本书
  const slips = new Map();
  const slipText = (u, held) => { const p = progress(u.id, manifests[u.id]); return `<b>${u.b.vol}</b><small>${p.where} · 活页 ${p.done}/${p.total}${held ? ' · 再点一下拿到书桌看' : ''}</small>`; };          // 拿在手里翻面预览时，末尾多一句提示
  const slipOf = (g) => {
    let t = slips.get(g);
    if (!t) {
      const u = g.userData;
      if (u.exp) t = tag(`<b>${u.exp.stampName}</b><small>${u.exp.n} 张活页 · 点一下看</small>`, 'desk-slip');          // 全景指着实验格：标签牌远看小，纸条替它说这一格是什么
      else if (u.lesson) t = tag(`<b>${u.lesson.title}</b><small>${u.b.subject} ${u.b.vol} · ${u.lesson.fig || ''}</small>`, 'desk-slip', () => openLesson(u.lesson));          // 实验格里的小书：纸条写着哪一张，点它翻开书里那一张
      else t = tag(slipText(u, false), 'desk-slip', () => openBook(u.id));
      t.anchor(-50, -100).show(false);
      if (u.exp) t.noPointer();          // 纸条浮在抽屉口正中：别接指针（不然盖住光标，canvas 一收到 pointerleave 悬停就灭了）；整个抽屉口本来就点得开
      slips.set(g, t);
    }
    return t;
  };

  // ---- 翻面预览（借 mawise 书架的抽出/翻面状态机）：点书先抽出来、转身封面朝人；再点它拿到书桌，点别处塞回去 ----
  const startPreview = (g) => {
    const u = g.userData;
    preview = g;
    u.hiCover();          // 封面正对人了：换高清的
    slipOf(g).text(slipText(u, true)).show(false);          // 飞过去的时候纸条先不显，停住了再亮（文字换成“再点一下拿到书桌看”）
    move(g, previewPose(g), 'preview');
    previewShot(u.cell, g);
  };
  /** 把手里这本塞回那一排。keepShot：镜头别退回平常的格特写（一会儿自己会动镜头的场合用）。返回值：下一本要等它让出格口的毫秒 */
  function unpreview(keepShot = false) {
    if (!preview) return 0;
    const g = preview; preview = null;
    const t = slips.get(g);
    if (g.userData.mode !== 'preview') { t?.text(slipText(g.userData, false)); return 0; }
    if (t) { t.text(slipText(g.userData, false)); t.show(false); }
    move(g, shelfPose(g), 'shelve');
    if (!keepShot && open === g.userData.cell) cellShot(open);          // 镜头退回这一格平常的样子
    return 260;
  }

  // ---- 推近一格、退回全景、拿一本书 ----
  function openCell(c) {
    if ((!c?.subject && c?.kind !== 'exp' && c?.kind !== 'soon') || open === c || leaving) return;          // 小学那排没书也放进来：推近了看“即将上架”的牌
    if (open) closeCell(true);
    open = c; backBtn.hidden = false;
    for (const g of items) if (g.userData.cell === c) g.userData.midCover();          // 推近了：飞下来的路上会看到封面，给这一格贴上中等的封面
    cellShot(c); mood.focus(cellCenter(c));
  }
  function closeCell(quick = false) {
    const c = open; if (!c) return;
    unpreview(true);          // 手里有书在预览：先塞回去（镜头一会儿自己会动，不用先退回格特写）
    open = null; backBtn.hidden = true; hoverB = null; hoverC = null;
    for (const t of slips.values()) t.show(false);
    if (!quick) { homeShot(); mood.focus(null); }
  }
  function openBook(id) {
    if (leaving) return;
    if (id.startsWith('dili-')) {          // 地理：先进地理世界，这本书转到正前方（球从书所在的那个学段格起飞）
      const g0 = items.find((x) => x.userData.id === id);
      return goWorld(g0?.userData.cell || cells.find((c) => c.subject?.name === '地理'), id);
    }
    const g = items.find((x) => x.userData.id === id);
    if (!g) { location.href = bookHref(id); return; }
    if (preview && preview !== g) unpreview(true);          // 拿了别的书（点纸条）：手里这本先塞回去
    if (preview === g) { slips.get(g)?.text(slipText(g.userData, false)); preview = null; }          // 就是手里这本：从预览的姿势直接起飞
    leaving = g; ui.classList.add('leaving'); canvas.style.cursor = ''; g.userData.hiCover();
    for (const t of slips.values()) t.show(false);
    move(g, deskPose(g), 'todesk'); moodT = 0; moodRate = 1 / 0.8;          // 书飞过去的这一秒里，光回到书里白天的样子
    setTimeout(() => deskShot(g.userData), 160);
  }
  const openLesson = (L) => { if (leaving) return; location.href = `${bookHref(L.b.id)}#live=${L.id}`; };          // 实验卡：直接翻到书里那一张活页
  // 地理：地球仪的球从架子上飞起来、越来越大，飞到地理世界一打开时地球在屏幕上的位置和大小（earthCircle），这一帧盖着换页面——两个球叠在一起
  function goWorld(cell, focus) {
    const s = cell?.subject;
    if (leaving || !s) return;
    unpreview(true);          // 手里有书在预览：先塞回去再走
    const f = focus || (last?.book && cell.books.some((b) => b.id === last.book) ? last.book : cell.books[0].id);
    leaving = { world: true, cell, t: 0, focus: f }; ui.classList.add('leaving'); canvas.style.cursor = ''; hoverSc = null;
    try { sessionStorage.setItem('livebook.geoLevel', cell.level); } catch { /* 隐私模式 */ }          // 回来时球还落回这个学段的地理格
    preloadWorld();          // 飞的这一秒半里，先把月亮图下好（地球的贴图书桌上的地球仪本来就用着）
    if (open) closeCell(true);
    stage.calm = true;          // 不跟着鼠标晃
    const ball = cell.thing?.userData.ball;
    if (ball) {
      const T = cell.thing.userData; T.bake();          // 球自己转过的角度并进铜圈的朝向里，再整个转到地理世界里地球的朝向
      stage.scene.attach(ball); ball.traverse((o) => { o.castShadow = false; });
      leaving.ball = { o: ball, p: ball.position.clone(), q: ball.quaternion.clone(), sc: ball.scale.x, R: T.R, q1: new THREE.Quaternion().setFromAxisAngle(Y, (-90 - worldLon0(f) - WORLD_SETTLE) * D2R) };          // 还差一点没转到：揭开以后地理世界里的地球接着转过去（不在这里停住）
    }
  }

  // 地球仪飞到位：截一张图盖着（和地理世界一打开的画面叠在一起），收走书桌，在这个舞台上搭地理世界；地理世界的地球贴图好了就揭开（window.__dropSnap）
  function toWorld(L) {
    const url = `?subject=dili&focus=${L.focus}`, shot = stage.snapshot();
    if (!enterWorld) { try { sessionStorage.setItem('livebook.snap', shot); } catch { /* 存不下就直接换 */ } location.href = url; return; }
    const img = document.createElement('img'); img.className = 'inpage-snap'; img.src = shot; document.body.append(img);
    const C = earthCircle(), orbit = document.createElement('div'); orbit.className = 'inpage-orbit';          // 地球外面一道转着的金色轨道光：正在进去，不是卡住了
    Object.assign(orbit.style, { left: `${C.cx}px`, top: `${C.cy}px`, width: `${C.r * 2.5}px`, height: `${C.r * 2.5}px` }); document.body.append(orbit); setTimeout(() => orbit.classList.add("on"), 60);
    window.__dropSnap = () => { window.__dropSnap = () => {}; img.classList.add('out'); orbit.classList.add('out'); setTimeout(() => { img.remove(); orbit.remove(); }, 360); };
    img.decode().catch(() => {}).then(() => {          // 截图真的盖上了，再收书桌（不然中间会露出一帧空舞台）
      history.pushState(null, '', url);
      ac.abort(); ui.remove(); for (const t of slips.values()) t.remove(); stage.updaters.delete(tick); mood.dispose();
      document.body.classList.remove('mood', 'home'); document.documentElement.classList.remove('to-home');
      if (L.ball) { stage.scene.remove(L.ball.o); disposeTree(L.ball.o); }
      stage.scene.remove(group); disposeTree(group);
      enterWorld(L.focus, { settle: WORLD_SETTLE });
    });
  }

  // 书落到书桌中间、镜头停稳了：就在这个舞台上换成书里那本书
  function enter(g) {
    const u = g.userData;
    if (!enterBook) { location.href = bookHref(u.id); return; }
    history.pushState(null, '', bookHref(u.id));
    ac.abort(); ui.remove(); for (const t of slips.values()) t.remove(); stage.updaters.delete(tick); mood.dispose(); document.body.classList.remove('mood');
    for (const o of [...group.children]) if (o !== g) { group.remove(o); disposeTree(o); }          // 各科的纸、书、那几件东西都在镜头外面了：先收走；拿下来的这本留着，等书里那本书的封面画好了再收
    document.body.classList.remove('home'); document.body.classList.add('book-enter');
    document.documentElement.classList.remove('to-home');        // 从书里回到首页时 index.html 加的（藏起书里的按钮）：不去掉的话，再拿一本书进来，顶栏的目录、活页和翻页条都不见了
    enterBook(u.id, () => { stage.scene.remove(group); disposeTree(g); });
  }

  // ---- 指针 ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), qWob = new THREE.Quaternion();
  const aim = (e) => { ndc.set((e.clientX / viewport.width) * 2 - 1, -(e.clientY / viewport.height) * 2 + 1); ray.setFromCamera(ndc, stage.camera); };
  // 拾取：点书脊、书、标签牌、那件东西，都属于它那一格；书脊那一条小面在盒子的前面，先被点着——也归这本书
  const under = (o, root) => { for (let p = o; p; p = p.parent) if (p === root) return true; return false; };
  const owners = new Map();
  for (const cell of [...cells, ...expCells]) {
    for (const part of [cell.card, ...(cell.pile || []), cell.thing?.userData.body || cell.thing]) part?.traverse(mesh => { if (mesh.isMesh) owners.set(mesh, cell); });
  }
  for (const cell of [...cells, ...expCells]) owners.set(cell.door, cell);          // 门板：整格的口都归这一格
  const cardOwner = new Map();          // 实验格里的小书：点到书身认出是哪一本
  for (const cg of cardItems) cg.traverse((m) => { if (m.isMesh) { cardOwner.set(m, cg); owners.set(m, cg.userData.cell); } });
  for (const book of items) book.traverse((mesh) => { if (mesh.isMesh) owners.set(mesh, book.userData.cell); });
  const surfaces = [...owners.keys()];
  const globeMeshes = new Set();          // 地理的地球仪（初中、高中两格各一个）：点它不是推近格子，是进地理世界
  for (const c of cells) if (c.subject?.name === '地理') c.thing?.traverse((o) => { if (o.isMesh) globeMeshes.add(o); });
  const hitCell = () => {          // 先看真实的东西（书、牌、那件东西），都没有才算点在格子的空处（门板）——但东西得在进格时穿过的那块门板的同一格里：竖屏俯角大，射线会从上排格的空处漏下去、穿过地板（家具不参与拾取）捡到下排格的卡，那种归门板那格
    const hs = ray.intersectObjects(surfaces, false);
    const h = hs.find((x) => !x.object.userData.door);
    const d = h && hs.find((x) => x.object.userData.door && x.distance < h.distance);
    const hit = h && (!d || owners.get(d.object) === owners.get(h.object)) ? h : d || hs[0];
    return { cell: owners.get(hit?.object), obj: hit?.object };
  };
  const pickCell = () => hitCell().cell;
  const pickBook = () => {
    const inCell = items.filter((g) => g.userData.cell === open && (g.userData.mode === 'cell' || g === preview));          // 拿在手里翻面预览的那本也点得着：再点一下就是拿到书桌
    const hit = ray.intersectObjects(inCell, true)[0];
    return hit ? inCell.find((g) => under(hit.object, g)) : null;
  };
  const pickCard = () => {
    const inCell = cardItems.filter((cg) => cg.userData.cell === open);
    const hit = ray.intersectObjects(inCell, true)[0];
    return hit ? cardOwner.get(hit.object) : null;
  };
  const canvas = document.getElementById('c'), ac = new AbortController(), on = { signal: ac.signal };
  canvas.addEventListener('pointermove', (e) => {
    if (leaving || landing) return;
    aim(e);
    if (open) {
      hoverB = pickBook(); hoverSc = null;
      hoverC = open.kind === 'exp' ? pickCard() : null;          // 实验格推近了：指着哪本小书
      const { cell, obj } = hoverB || hoverC ? {} : hitCell();          // 书后面的牌、那件东西也拦得住射线
      other = cell && cell !== open ? cell : null;
      hoverT = cell === open && cell.thing && under(obj, cell.thing) ? cell : null;          // 推近了指着那件东西：它也活过来
    } else {
      hoverB = null; other = null; hoverT = null; hoverC = null;
      const cell = pickCell();
      hoverSc = cell?.subject || cell?.kind === 'soon' ? cell : null;          // 全景指着哪一格（悬停亮牌、东西活过来都按格来：一科两格；小学占位格也亮，提示点得动）
      hoverE = cell?.kind === 'exp' ? cell : null;          // 全景指着实验格：标签牌亮起来
    }
    canvas.style.cursor = hoverB || hoverSc || hoverT || other || hoverC || hoverE ? 'pointer' : '';
  }, on);
  canvas.addEventListener('pointerleave', () => { hoverSc = hoverB = hoverT = hoverC = hoverE = null; }, on);
  canvas.addEventListener('click', (e) => {
    if (leaving || landing) return;
    aim(e);
    const { cell, obj } = hitCell();
    const s = cell?.subject;
    if (s?.name === '地理' && globeMeshes.has(obj)) return goWorld(cell);          // 点哪个格的地球仪，球就从那个格飞起来
    if (open) {
      if (cell === open && (under(obj, open.card) || (open.thing && under(obj, open.thing)))) return unpreview();          // 点牌或那件东西：不动（手里有书在预览就先塞回去）
      if (open.kind === 'exp' && cardOwner.get(obj)?.userData.cell === open) return openLesson(cardOwner.get(obj).userData.lesson);          // 实验格推近了，点这本小书：翻开书里那一张（要在“点这一格的书”之前判——实验格也是一格，落到那分支会被空书架吞掉）
      if (cell === open && !obj?.userData.door) {          // 点这一格的书：先抽出来翻面看封面（门板不算——那是格子的空处）
        const g = pickBook();
        if (g) {
          if (g === preview) return openBook(g.userData.id);          // 已经翻过来看封面了：再点一下拿到书桌
          const wait = unpreview(true);          // 手里原来那本先让出格口，这本再出来（两本同一路线会撞上）
          setTimeout(() => { if (!leaving && !landing && open === g.userData.cell && g.userData.mode === 'cell') startPreview(g); }, wait);
          return;
        }
        return unpreview();          // 点书缝里的空处：塞回去（没拿书就不动）
      }
      return cell && cell !== open ? openCell(cell) : closeCell();          // 点别的格（别的科、实验小格）：切过去；点这一格的空处或架子木头：回全景
    }
    if (s || cell?.kind === 'exp' || cell?.kind === 'soon') openCell(cell);
  }, on);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open && !leaving && !document.getElementById('overview')) closeCell(); }, on);

  // ---- 从书里回来（点了“‹ 书架”）：那本书先在书桌中间，揭开盖着的截图以后回到摊开的那一排里 ----
  let backFrom = null;
  try { backFrom = sessionStorage.getItem('livebook.homeFrom'); sessionStorage.removeItem('livebook.homeFrom'); } catch { /* 隐私模式 */ }
  const ret = items.find((g) => g.userData.id === backFrom);
  let fromWorld = null;
  try { fromWorld = JSON.parse(sessionStorage.getItem('livebook.homeFromWorld') || 'null'); sessionStorage.removeItem('livebook.homeFromWorld'); } catch { /* 隐私模式 */ }
  let waitCover = null, landing = null;
  if (ret) {
    const u = ret.userData;
    place(ret, deskPose(ret)); u.mode = 'held'; deskShot(u, true); u.hiCover();          // 这本书占满画面，要和书里最后一帧一样清楚
    moodK = moodT = 0; mood.set(0);          // 和书里最后一帧一样亮；揭开截图以后窗光再慢慢出来
    ui.classList.add('leaving');          // 书回到那一排以后，屏幕上的纸片再浮出来
    // 书里最后一帧（合上的书）还盖在上面：等这本书的封面贴图好了（下面已经是同一个画面）再揭开
    waitCover = { g: ret, t: 0, frames: 0, go: () => {
      window.__dropSnap?.();
      setTimeout(() => { moodT = 1; moodRate = 1 / 1.6; }, 340);
      setTimeout(() => {          // 盖着的截图淡出完了再动（不然有一两帧重影）：镜头推回它那一格，书从桌上飞回架里
        open = u.cell; backBtn.hidden = false;
        move(ret, shelfPose(ret), 'back');
        cellShot(u.cell); mood.focus(cellCenter(u.cell));
      }, 340);
      setTimeout(() => ui.classList.remove('leaving'), 1000);
    } };
  } else if (fromWorld && geoCell?.thing) {
    // 从地理世界回来：屋里还是夜空，地球仪的球在地理世界里地球的位置、大小、朝向上；揭开截图以后它落回铜圈，屋里的光再亮起来
    homeShot(true); stage.calm = true; ui.style.transition = 'none'; ui.classList.add('leaving'); void ui.offsetWidth; ui.style.transition = '';          // 屏幕上的纸片先藏起来（不要淡出的过程）
    const T = geoCell.thing.userData, ball = T.ball; T.bake(); stage.scene.attach(ball); ball.traverse((o) => { o.castShadow = false; });
    const start = ballAt(fromWorld, T); ball.position.copy(start.p); ball.scale.setScalar(start.sc); ball.quaternion.setFromAxisAngle(Y, fromWorld.spin);
    mood.night(1); T.glow(1);
    landing = { T, ball, p: start.p.clone(), sc: start.sc, q: ball.quaternion.clone(), t: -0.36 };          // 先等盖着的截图淡出（0.34 秒）
    window.__dropSnap?.();
  } else { homeShot(true); window.__dropSnap?.(); }
  stage.onResize = () => {
    if (leaving) return;
    tall = tallDesk();          // 手机转成竖着拿：镜头抬高一点往下看
    if (preview && preview.userData.mode === 'preview') { preview.userData.to = previewPose(preview); return previewShot(preview.userData.cell, preview, true); }          // 手里这本：翻身的仰角、大小跟新镜头走
    if (open) cellShot(open, true); else homeShot(true);
  };

  // ---- 每帧 ----
  const tick = (dt) => {
    if (waitCover) { const w = waitCover; w.t += dt; if (w.g.userData.coverHiReady) w.frames++; if (w.frames > 2 || w.t > 1.6) { waitCover = null; w.go(); } }
    const time = performance.now() / 1000;
    if (moodK !== moodT) { moodK = moodT > moodK ? Math.min(moodT, moodK + dt * moodRate) : Math.max(moodT, moodK - dt * moodRate); mood.set(moodK); }
    mood.tick(dt, time);
    for (const c of cells) {          // 科目格的牌和那件东西：全景指着哪格，哪格亮（一科两格，悬停都按格来）
      if (!c.card) continue;
      const want = leaving ? 0 : (!open && hoverSc === c) || (open && hoverT === c) ? 1 : 0;
      c.hot += (want - c.hot) * Math.min(1, dt * 7);
      c.card.userData.face.material.emissiveIntensity = 0.16 + c.hot * 0.12;
      if (leaving?.world && leaving.cell === c) continue;          // 飞去地理世界的那一个：下面单独转（不重复转两次）
      c.thing?.userData.tick(dt, c.hot, time);
    }
    for (const c of expCells) {          // 实验格的标签牌：全景指着哪格，哪张牌亮起来（同科目牌），牌上浮出纸条替它报名字
      const want = leaving ? 0 : !open && hoverE === c ? 1 : 0;
      c.hot = (c.hot || 0) + (want - (c.hot || 0)) * Math.min(1, dt * 7);
      c.card.userData.face.material.emissiveIntensity = 0.16 + c.hot * 0.12;
      slipOf(c.card).at(c.cx, c.y0 + 0.13, MOUTH - 0.042).show(c.hot > 0.4 && !leaving && !landing);
    }
    for (const g of items) {
      const u = g.userData;
      if (u.mode === 'cell') {
        const P = shelfPose(g);
        u.hv += ((hoverB === g ? 1 : 0) - u.hv) * Math.min(1, dt * 9);
        P.p.y += u.hv * 0.03;          // 指着它：从架子上轻轻抽出一点，书头顶上浮出小纸条（底边贴着书头）
        place(g, P);
        slipOf(g).anchor(-50, -100).at(P.p.x, u.cell.y0 + BOOK_H + u.hv * 0.03 + 0.02, P.p.z).show(u.hv > 0.35 && !leaving && !landing);          // 预览时纸条吊在书底下，回架上换回头顶（anchor 得跟着搬回来）
      } else if (u.mode !== 'held') {
        u.k = clamp01(u.k + dt / (u.mode === 'todesk' || u.mode === 'back' ? 1.0 : u.mode === 'preview' || u.mode === 'shelve' ? 0.8 : 0.75));
        place(g, lerpPose(u.from, u.to, u.k, u.mode));
        if (u.k >= 1) {
          if (u.mode === 'todesk') { u.wait = (u.wait || 0) + dt; if (!u.sent && (stage.settled(0.006) || u.wait > 0.9)) { u.sent = true; enter(g); return; } continue; }          // 镜头停稳了再换（两边是同一个画面）
          if (u.mode === 'preview') {          // 翻过来举在格口前偏下：封面正对镜头，像拿在手里轻轻晃；纸条吊在书底下（头顶上要让给邻座的书脊）
            g.position.copy(u.to.p);
            g.position.y += Math.sin(time * 1.6) * 0.006;
            g.quaternion.copy(u.to.q).premultiply(qWob.setFromAxisAngle(Y, Math.sin(time * 0.8) * 0.02));
            slipOf(g).anchor(-50, 0).at(g.position.x, g.position.y - (BOOK_H * u.to.sc) / 2 - 0.05, g.position.z).show(!leaving && !landing);
            continue;
          }
          u.mode = 'cell';          // back / shelve：回到架上自己那格，立好
        }
      }
    }
    for (const cg of cardItems) {          // 实验格里的小书：指着哪本，哪本从架子上轻轻抽出来一点、书头上浮出小纸条（底边贴着书头）
      const u = cg.userData;
      u.hv += ((hoverC === cg ? 1 : 0) - u.hv) * Math.min(1, dt * 9);
      cg.position.y = u.y + u.hv * 0.045;
      slipOf(cg).at(cg.position.x, u.y + LEAF_H / 2 + u.hv * 0.045 + 0.02, cg.position.z).show(u.hv > 0.35 && !leaving && !landing);
    }
    if (landing) {          // 从地理世界回来：球落回铜圈，夜色退去，窗光回来
      const Lg = landing; Lg.t += dt;
      if (Lg.t < 0) { const st = ballAt(fromWorld, Lg.T); Lg.p.copy(st.p); Lg.sc = st.sc; Lg.ball.position.copy(st.p); Lg.ball.scale.setScalar(st.sc); }          // 截图还盖着：按画好的镜头摆准（刚启动时镜头的矩阵还没更新）
      const k = ease(clamp01(Lg.t / 1.7)), th = Lg.T, stand = geoCell.thing;
      stand.updateWorldMatrix(true, false);
      const slotP = stand.localToWorld(th.slot.p.clone()), slotQ = stand.getWorldQuaternion(new THREE.Quaternion()).multiply(th.slot.q), slotS = stand.getWorldScale(new THREE.Vector3()).x;
      Lg.ball.position.lerpVectors(Lg.p, slotP, k); Lg.ball.position.y += Math.sin(Math.PI * k) * 0.1;
      Lg.ball.scale.setScalar(Lg.sc + (slotS - Lg.sc) * k); Lg.ball.quaternion.slerpQuaternions(Lg.q, slotQ, k);
      mood.night(1 - ease(clamp01((Lg.t - 0.3) / 1.4))); th.glow(1 - k);
      if (Lg.t >= 1.7) {
        stand.attach(Lg.ball); Lg.ball.position.copy(th.slot.p); Lg.ball.quaternion.copy(th.slot.q); Lg.ball.scale.setScalar(1); Lg.ball.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        mood.night(0); th.glow(0); landing = null; stage.calm = false; ui.classList.remove('leaving');
      }
    }
    if (leaving?.world) {
      const L = leaving, B = L.ball; L.t += dt;
      const k = ease(clamp01((L.t - 0.15) / 1.6));
      mood.night(ease(clamp01(L.t / 1.25)));          // 屋里暗成夜空，星星出来
      if (B) {
        const end = ballAt(earthCircle(), B);          // 终点跟着现在的镜头算
        B.o.position.lerpVectors(B.p, end.p, k); B.o.position.y += Math.sin(Math.PI * k) * 0.12;
        B.o.scale.setScalar(B.sc + (end.sc - B.sc) * k);
        B.o.quaternion.slerpQuaternions(B.q, B.q1, k);          // 地轴转成竖直、经度转到地理世界里地球朝着镜头的那一面
        L.cell.thing.userData.glow(k);          // 全按此刻的昼夜亮起来，外面一圈淡蓝的大气
      }
      if (L.t >= 1.76 && !L.sent) { L.sent = true; toWorld(L); }          // 球一停稳就接过去
    }
    updateTags(stage.camera);
  };
  stage.updaters.add(tick);
  stage.start();
  window.__home = { stage, items, cards: cardItems, subjects, cells: [...cells, ...expCells], openBook, openCell, closeCell, goWorld, hit: (x, y) => { aim({ clientX: x, clientY: y }); const { cell, obj } = hitCell(); return { cell: cell ? (cell.subject?.name || cell.stampName || cell.kind) : null, ci: cell ? [...cells, ...expCells].indexOf(cell) : -1, door: !!obj?.userData.door }; } };          // 给测试、录屏脚本用（同书里的 window.__lb）；hit：屏幕上这一点拾取到了哪一格（ci：格在 cells 里的序号，探针按格身份比，不看名字——初中高中两排同名科目）
}

/**
 * 首页的光：一扇窗（在左后方、画面外）透进来的傍晚阳光——一盏带窗格图案的聚光灯，投出窗格和窗外树叶的影子；屋里的天光调暗、偏冷，
 * 远处的桌面没进暗处。set(k)：k = 1 首页的窗光，k = 0 书里白天的光（舞台原来的灯）；dispose()：拿走这盏灯，舞台的灯原样放回。
 */
function windowLight(stage, target) {
  const sc = stage.scene, hemi = sc.children.find((o) => o.isHemisphereLight), sun = stage.sun;
  const desk = stage.desk?.material;
  const base = { hI: hemi.intensity, hC: hemi.color.clone(), hG: hemi.groundColor.clone(), sI: sun.intensity, sC: sun.color.clone(), bg: sc.background.clone(), fC: sc.fog.color.clone(), fN: sc.fog.near, fF: sc.fog.far, dC: desk?.color.clone() };
  const dusk = { hI: 0.62, hC: new THREE.Color(0xa7b6d2), hG: new THREE.Color(0x5b4534), sI: 0.22, sC: new THREE.Color(0xffe2bd), bg: new THREE.Color(0x2b231d), fC: new THREE.Color(0x2b231d), fN: 5.2, fF: 12.5, dC: new THREE.Color(0xd6cbbd) };          // 桌面：窗光底下木头不那么橙
  const LIGHT = new THREE.Vector3(-5.4, 6.4, 6.1);          // 窗在观者的左后方（画面外）：光从这边斜照到架上——书脊亮着，书的影子斜落在背板上（和物理那束白光同一个方向；不能在架子背后，背板会把它全挡掉）
  const spot = new THREE.SpotLight(0xffe6c8, 0, 0, 0.3, 0.3, 0);          // 张角放宽一点：整面 6.6 米宽的架子都在光里
  spot.position.copy(target).add(LIGHT); spot.target.position.copy(target);
  spot.map = goboTexture(); spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0002; spot.shadow.normalBias = 0.008;
  Object.assign(spot.shadow.camera, { near: 3, far: 22 });
  sc.add(spot, spot.target);
  // 镜头这边补一点柔光（不投影）：照亮桌签、器物朝着人的那一面，窗光和长影子还在
  const fill = new THREE.DirectionalLight(0xffeedd, 0); fill.position.copy(target).add(new THREE.Vector3(0.6, 2.2, 5)); fill.target.position.copy(target); sc.add(fill, fill.target);
  // 光里的浮尘：一小团慢慢飘的亮点，只在窗光照到的那一束里
  const NM = 90, mp = new Float32Array(NM * 3), seeds = Array.from({ length: NM }, (_, i) => ({ u: (Math.sin(i * 12.9) * 0.5 + 0.5) * 2 - 1, v: (Math.sin(i * 7.7 + 1) * 0.5 + 0.5) * 2 - 1, t: 0.03 + (Math.sin(i * 3.3) * 0.5 + 0.5) * 0.16, ph: i * 1.7 }));
  const dir = LIGHT.clone().normalize(), side = new THREE.Vector3(-dir.z, 0, dir.x).normalize(), upv = new THREE.Vector3().crossVectors(dir, side).normalize();
  const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mp, 3)), new THREE.PointsMaterial({ color: 0xfff0d8, size: 0.022, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  motes.frustumCulled = false; motes.raycast = () => {}; sc.add(motes);
  // 夜空（去地理世界的路上）：屋里的光全暗下去，桌子没进夜色，星星出来——和地理世界的天接得上
  const NIGHT = { hI: 0.05, hC: new THREE.Color(0x1d2c52), hG: new THREE.Color(0x04060c), bg: new THREE.Color(0x0a1330), fN: 0.4, fF: 4.2 };
  const SN = 700, sp = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { const u = Math.sin(i * 91.7) * 0.5 + 0.5, v = Math.sin(i * 47.3 + 2) * 0.5 + 0.5, th = u * Math.PI * 2, ph = Math.acos(1 - v * 1.2); sp.set([Math.sin(ph) * Math.cos(th) * 30, Math.cos(ph) * 30 - 4, Math.sin(ph) * Math.sin(th) * 30], i * 3); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: 0xdfe8ff, size: 0.09, map: dotTexture(), transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  stars.frustumCulled = false; stars.raycast = () => {}; stars.renderOrder = 55; sc.add(stars);
  // 夜色的幕：罩在镜头四周，把整间屋子（连玻璃、彩虹）一起盖进夜色里；飞起来的地球画在幕的后面（renderOrder 更大），还看得见
  const curtain = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: NIGHT.bg, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false }));
  curtain.renderOrder = 50; curtain.frustumCulled = false; curtain.raycast = () => {}; sc.add(curtain);
  const L = (a, b, k) => a + (b - a) * k;
  let kNow = 0, nNow = 0, fogOff = 0;
  // 雾从架子身后才开始（电脑上看全景时镜头离架子约 5.5）。手机竖着拿时镜头要退得更远才框得下，
  // 雾还按电脑的距离算的话，书和标签牌都蒙在雾里发黑。镜头比这个远多少，雾就往后挪多少
  const FOG_REF = 5.5;
  const fog = () => { sc.fog.near = L(L(base.fN, dusk.fN + fogOff, kNow), NIGHT.fN, nNow); sc.fog.far = L(L(base.fF, dusk.fF + fogOff, kNow), NIGHT.fF, nNow); };
  const aimAt = target.clone(), home = target.clone();          // 窗光照着哪里：平时是那几科，摊开一科时挪到摊开的那一排（光的方向不变，影子还是朝右前方）
  const api = {
    /** 窗光挪去照 p（null：回到那几科） */
    focus(p) { aimAt.copy(p || home); },
    set(k, n = nNow) {
      kNow = k; nNow = n;
      hemi.intensity = L(L(base.hI, dusk.hI, k), NIGHT.hI, n); hemi.color.copy(base.hC).lerp(dusk.hC, k).lerp(NIGHT.hC, n); hemi.groundColor.copy(base.hG).lerp(dusk.hG, k).lerp(NIGHT.hG, n);
      sun.intensity = L(base.sI, dusk.sI, k) * (1 - n); sun.color.copy(base.sC).lerp(dusk.sC, k);
      sc.background.copy(base.bg).lerp(dusk.bg, k).lerp(NIGHT.bg, n); sc.fog.color.copy(base.fC).lerp(dusk.fC, k).lerp(NIGHT.bg, n);
      fog();
      if (desk) desk.color.copy(base.dC).lerp(dusk.dC, k);
      spot.intensity = 4.4 * k * (1 - n); fill.intensity = 0.55 * k * (1 - n); motes.material.opacity = 0.55 * k * (1 - n); stars.material.opacity = n;
      curtain.material.opacity = Math.min(1, n * 1.15); curtain.visible = n > 0.001;
    },
    /** 去地理世界的路上暗成夜空（n = 0 傍晚 … 1 夜空） */
    night(n) { api.set(kNow, n); },
    tick(dt, t) {
      curtain.position.copy(stage.camera.position);
      const off = Math.max(0, stage.rig.cur.dist * stage.user.cur.zoom - FOG_REF);          // 跟着镜头现在的远近（镜头在走时雾也慢慢跟上，不会一下子变）
      if (Math.abs(off - fogOff) > 0.005) { fogOff = off; fog(); }
      if (target.distanceToSquared(aimAt) > 1e-8) { target.lerp(aimAt, Math.min(1, dt * 2.4)); spot.target.position.copy(target); spot.position.copy(target).add(LIGHT); }
      if (kNow <= 0.001) return;
      seeds.forEach((m, i) => {
        const along = LIGHT.clone().multiplyScalar(m.t + Math.sin(t * 0.05 + m.ph) * 0.01);
        const p = target.clone().addScaledVector(side, m.u * 1.6 + Math.sin(t * 0.13 + m.ph) * 0.05).addScaledVector(upv, m.v * 0.9 + Math.cos(t * 0.11 + m.ph) * 0.05).add(along);
        mp.set([p.x, Math.max(0.03, p.y), p.z], i * 3);
      });
      motes.geometry.attributes.position.needsUpdate = true;
    },
    dispose() { api.set(0, 0); sc.remove(spot, spot.target, fill, fill.target, motes, stars, curtain); stars.geometry.dispose(); stars.material.dispose(); curtain.geometry.dispose(); curtain.material.dispose(); spot.map?.dispose(); spot.shadow.map?.dispose(); motes.geometry.dispose(); motes.material.map?.dispose(); motes.material.dispose(); },
  };
  api.set(1);
  return api;
}
/** 窗格图案：一扇书房的格子窗（外框 + 两列三行的窗棂），光从格子里透过来，影子边是虚的；右上角窗外有几簇树叶的影子；越往边上光越弱 */
function goboTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  const X0 = 120, X1 = 904, Y0 = 90, Y1 = 934, COLS = 2, ROWS = 3, BAR = 14, cw = (X1 - X0) / COLS, ch = (Y1 - Y0) / ROWS;
  g.filter = 'blur(16px)'; g.fillStyle = '#3a3630'; g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);          // 窗棂的影子不是全黑：天光从旁边漏进来一点
  g.fillStyle = '#fff3de';
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) g.fillRect(X0 + i * cw + BAR / 2, Y0 + j * ch + BAR / 2, cw - BAR, ch - BAR);
  let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  g.filter = 'blur(18px)'; g.fillStyle = 'rgba(0,0,0,0.55)';
  for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(X1 - 20 - r() * 280, Y0 - 20 + r() * 260, 16 + r() * 40, 9 + r() * 20, r() * 3, 0, 7); g.fill(); }
  g.filter = 'none';
  const gr = g.createRadialGradient(512, 512, 120, 512, 512, 600); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.62)'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** 浮尘的小亮点 */
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/** 收走一棵物体树：几何体、材质、贴图都释放（描边的线材质是大家共用的，留着） */
function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [].concat(o.material || [])) { if (m.isLineMaterial) continue; for (const t of [m.map, m.emissiveMap]) if (t && !t.userData.shared) t.dispose(); m.dispose(); }          // 共用的贴图（地球）不扔
  });
}

/** 格口的标签牌：一张小卡片立在层板前沿上、往后仰着——正面写着科目（楷体，字距拉开）、版本 · 几册 · 几张活页，顶上一道这一科的颜色；最下一行是胶囊形的类型标签（学科色浅底、学科色字） */
function cellLabel({ name, color, sub, hint, muted }) {
  const CW = 0.5, CH = 0.13, TILT = 22 * D2R;          // 仰得少一点：全景的镜头本来就往下看，牌再仰字就看不清了
  const W = 1024, H = Math.round((W * CH) / CW), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = INK.paper; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 500; i++) { g.strokeStyle = `rgba(150,130,100,${Math.random() * 0.05})`; g.lineWidth = 1 + Math.random(); const x = Math.random() * W, y = Math.random() * H, a = Math.random() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.stroke(); }     // 纸的纤维
  const tone = muted ? INK.faint : color;          // 占位排（还没书）整块用“即将上架”的灰调，不当真科目张扬
  g.fillStyle = tone; g.fillRect(0, 0, W, 8);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = INK.text; g.font = '700 90px "Kaiti SC", "STKaiti", "KaiTi", serif'; g.fillText([...name].join(' '), W / 2, 104);
  g.fillStyle = muted ? INK.faint : INK.sub; g.font = '40px "Songti SC", "STSong", serif'; g.fillText(sub, W / 2, 180);
  g.font = '500 36px "Songti SC", "STSong", serif';          // 点一下会怎样：写成胶囊形类型标签（浅底 + 同色字），字号比副信息再小一档
  const pw = g.measureText(hint).width + 76, ph = 56, px = (W - pw) / 2, py = 198;
  g.fillStyle = soften(tone); pillPath(g, px, py, pw, ph); g.fill();
  g.fillStyle = tone; g.fillText(hint, W / 2, py + 38);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const card = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16 }));          // 立着的面窗光照得少：自己亮一点，字才清楚
  face.rotation.x = -TILT; face.position.set(0, (CH / 2) * Math.cos(TILT), (CH / 2) * Math.sin(TILT));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshLambertMaterial({ color: 0xf3eee2 }));
  back.rotation.set(TILT, Math.PI, 0); back.position.set(0, (CH / 2) * Math.cos(TILT), -(CH / 2) * Math.sin(TILT));
  for (const m of [face, back]) { m.castShadow = true; m.receiveShadow = true; card.add(m); }
  card.userData.face = face;
  return card;
}

// ---- 架子的木头：程序画的深胡桃木纹（同 Stage._desk 的画法），免得再带一张贴图 ----
let WOOD_TEX = null;
function woodTexture() {
  if (WOOD_TEX) return WOOD_TEX;
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#4a3527'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 800; i++) {
    const y = Math.random() * 512, w = 150 + Math.random() * 400, x = Math.random() * 512 - 60;
    g.strokeStyle = `hsla(${22 + Math.random() * 8}, ${34 + Math.random() * 10}%, ${10 + Math.random() * 14}%, ${0.07 + Math.random() * 0.13})`;
    g.lineWidth = 0.5 + Math.random() * 2;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 1; k <= 8; k++) g.lineTo(x + (w * k) / 8, y + Math.sin(k * 0.9 + y) * 2 + (Math.random() - 0.5) * 1.6);
    g.stroke();
  }
  WOOD_TEX = new THREE.CanvasTexture(c); WOOD_TEX.colorSpace = THREE.SRGBColorSpace; WOOD_TEX.wrapS = WOOD_TEX.wrapT = THREE.RepeatWrapping; WOOD_TEX.repeat.set(1.5, 1.5); WOOD_TEX.anisotropy = 8;
  WOOD_TEX.userData.shared = true;          // 整面架子共用这一张：disposeTree 不收它
  return WOOD_TEX;
}
function woodMat(tint = 0xffffff) { return new THREE.MeshLambertMaterial({ map: woodTexture(), color: tint }); }

/** 架子：背板、两侧板、层板（底座、每个学段排的底、顶）、列隔板（学段排里格与格之间，按格子动态摆；实验区四列三道＋两小排之间一道薄板） */
function shelfFurniture(group, cells, expCells) {
  const mid = SHELF.backZ + SHELF.depth / 2;
  const board = (w, h, d, x, y, z, tint) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), woodMat(tint));
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; group.add(m); return m;
  };
  board(SHELF.w, SHELF.h, SHELF.t, 0, SHELF.h / 2, SHELF.backZ - SHELF.t / 2);                 // 背板
  board(SHELF.t, SHELF.h, SHELF.depth + SHELF.t, -(SHELF.w + SHELF.t) / 2, SHELF.h / 2, mid);
  board(SHELF.t, SHELF.h, SHELF.depth + SHELF.t, (SHELF.w + SHELF.t) / 2, SHELF.h / 2, mid);   // 两侧板
  board(SHELF.w, ROW_C.y, SHELF.depth, 0, ROW_C.y / 2, mid, 0xe8dcc8);                          // 底座（浅一点，脚）
  for (const row of [ROW_XX, ROW_CZ, ROW_HS]) board(SHELF.w, 0.03, SHELF.depth, 0, row.y - 0.015, mid);          // 学段排的底板（最底下那排的底 = 实验区的顶）
  const capH = SHELF.h - (ROW_HS.y + ROW_HS.h);
  board(SHELF.w, capH, SHELF.depth, 0, ROW_HS.y + ROW_HS.h + capH / 2, mid);                      // 顶
  for (const lv of LEVELS) {          // 学段排里的列隔板：格与格之间一道，跟着格子走（加一门学科就多一道）
    const rowCells = cells.filter((c) => c.level === lv && c.kind === 'subject');
    const row = lv === '高中' ? ROW_HS : lv === '初中' ? ROW_CZ : ROW_XX;
    for (const c of rowCells.slice(0, -1)) board(0.024, row.h + 0.03, 0.44, c.x1, row.y + row.h / 2, mid);
  }
  for (const c of expCells.slice(0, -1)) board(0.02, ROW_C.h, 0.44, c.x1, ROW_C.y + ROW_C.h / 2, mid);          // 实验区八小格之间的列隔板：跟着格界走
}

/** 学段牌：排左端立着的一块竖排铜边木牌（高中 / 初中 / 小学），像图书馆架子上的分区牌 */
function levelPlate(lv) {
  const PW = 0.16, PH = 0.56, TILT = 8 * D2R;
  const W = 160, H = Math.round((W * PH) / PW), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#6b4a2e'); grad.addColorStop(0.5, '#7d5836'); grad.addColorStop(1, '#5d4028');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(40,24,10,${Math.random() * 0.08})`; g.lineWidth = 1 + Math.random(); const x = Math.random() * W, y = Math.random() * H, a = Math.random() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke(); }          // 木纹的笔触
  g.fillStyle = '#c69a4c'; g.fillRect(0, 0, W, 14); g.fillRect(0, H - 14, W, 14); g.fillRect(0, 0, 8, H); g.fillRect(W - 8, 0, 8, H);          // 四边铜包角
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f4ead8';
  g.font = '700 92px "Kaiti SC", "STKaiti", "KaiTi", serif';
  for (const [i, ch] of [...lv].entries()) g.fillText(ch, W / 2, (H / 2) - ([...lv].length - 1) * 46 + i * 92);          // 竖排：一个字一行
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const plate = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(PW, PH), new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.14 }));
  face.rotation.x = -TILT; face.position.set(0, (PH / 2) * Math.cos(TILT), (PH / 2) * Math.sin(TILT));
  const back = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.008, PH + 0.008, 0.01), woodMat(0x8a6a48));
  back.position.set(0, (PH / 2) * Math.cos(TILT) - 0.004, -(PH / 2) * Math.sin(TILT) - 0.006); back.rotation.x = -TILT;
  for (const m of [face, back]) { m.castShadow = m.receiveShadow = true; plate.add(m); }
  return plate;
}

/** 实验类型的墨线小图（烧瓶、放大镜、眼睛、尺子、齿轮、书签）：抽屉的标签牌和里面的活页卡都用它——图标 + 文案，一眼认出这一类 */
function typeIcon(g, name, cx, cy, s, color) {
  const col = color || EXP_COLORS[name] || '#8a7a5a';
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = col; g.fillStyle = col; g.lineJoin = g.lineCap = 'round';
  g.lineWidth = Math.max(2.5, s / 9);
  const j = (k) => (hash(k, 3) - 0.5) * s * 0.06;          // 手绘的轻轻一抖
  const stroke = (pts, close = false) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * s + j(i), y * s + j(i + 7)) : g.moveTo(x * s, y * s))); if (close) g.closePath(); g.stroke(); };
  if (name === '实验') {          // 锥形烧瓶：细颈宽底，液面上一粒气泡
    stroke([[-0.12, -0.5], [-0.12, -0.12], [-0.42, 0.38]]);
    stroke([[0.12, -0.5], [0.12, -0.12], [0.42, 0.38]]);
    stroke([[-0.42, 0.38], [0.42, 0.38]]);
    stroke([[-0.2, 0.1], [0.2, 0.1]]);          // 液面
    g.beginPath(); g.arc(-0.08 * s + j(3), 0.26 * s, s * 0.05, 0, 7); g.stroke();          // 气泡
  } else if (name === '探究') {          // 放大镜
    g.beginPath(); g.arc(-0.1 * s, -0.1 * s, s * 0.3, 0, 7); g.stroke();
    stroke([[0.12, 0.12], [0.42, 0.42]]);
  } else if (name === '观察') {          // 眼睛
    stroke([[-0.46, 0], [-0.15, -0.28], [0.15, -0.28], [0.46, 0]]);
    stroke([[-0.46, 0], [-0.15, 0.28], [0.15, 0.28], [0.46, 0]]);
    g.beginPath(); g.arc(0, 0, s * 0.15, 0, 7); g.stroke();          // 瞳
  } else if (name === '测量') {          // 斜放着的直尺，带刻度
    g.rotate(-0.32);
    stroke([[-0.48, -0.14], [0.48, -0.14], [0.48, 0.18], [-0.48, 0.18]], true);
    for (let i = 1; i <= 5; i++) { const x = -0.48 + (i * 0.96) / 6; stroke([[x, -0.14], [x, -0.14 + (i % 2 ? 0.1 : 0.06)]]); }          // 一长一短的刻度
  } else if (name === '活动') {          // 齿轮：动手装一装
    g.beginPath(); g.arc(0, 0, s * 0.28, 0, 7); g.stroke();
    g.beginPath(); g.arc(0, 0, s * 0.11, 0, 7); g.stroke();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; stroke([[Math.cos(a) * 0.28, Math.sin(a) * 0.28], [Math.cos(a) * 0.42, Math.sin(a) * 0.42]]); }
  } else {          // 其他：一枚书签
    stroke([[-0.16, -0.44], [-0.16, 0.3], [0, 0.12], [0.16, 0.3], [0.16, -0.44]], true);
  }
  g.restore();
}

/** 小学排（还没书）的“分组卡”：规范④空状态——淡色虚线轮廓占位（不垫大片纸板），中间“暂无书籍 · 即将上架”，下沿一排类型小签：这些活页上架后就摆这儿 */
function soonCard() {
  const CW = 3.2, CH = 0.44;          // 卡做窄点：推近看这一排时正好在画里
  const W = 1600, H = Math.round((W * CH) / CW), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,0.05)';          // 虚线圈里淡淡一层白：轮廓的“占位”感，不是一块实心的东西
  const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  rr(14, 14, W - 28, H - 28, 42); g.fill();
  g.setLineDash([30, 22]); g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 5; g.stroke(); g.setLineDash([]);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = INK.faint; g.font = '500 46px "Songti SC", "STSong", serif'; g.fillText('暂无书籍 · 即将上架', W / 2, 76);
  const names = Object.keys(EXP_COLORS), cw = 176, ch = 68, gap = 28;          // 六类各一枚小签：浅色底胶囊 + 墨线图标 + 同色字（规范里的类型标签）
  for (const [i, n] of names.entries()) {
    const x = (W - (names.length * cw + (names.length - 1) * gap)) / 2 + i * (cw + gap), y = H - 102;
    g.fillStyle = soften(EXP_COLORS[n], 0.88); pillPath(g, x, y, cw, ch); g.fill();
    typeIcon(g, n, x + 40, y + ch / 2, 38);
    g.fillStyle = EXP_COLORS[n]; g.font = '500 38px "Kaiti SC", "STKaiti", "KaiTi", serif'; g.textAlign = 'left'; g.fillText(n, x + 72, y + ch / 2 + 13); g.textAlign = 'center';
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const card = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));          // 不吃光的一层轮廓：别让窗光把它照花
  face.position.set(0, CH / 2, 0);
  card.add(face);
  return card;
}

/** 实验抽屉的标签牌：左边类型墨线小图，右边这一类（实验、探究……）和几张 */
function expLabel(name, count) {
  const CW = 0.44, CH = 0.11, TILT = 22 * D2R;
  const W = 704, H = Math.round((W * CH) / CW), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = INK.paper; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 200; i++) { g.strokeStyle = `rgba(150,130,100,${Math.random() * 0.05})`; g.lineWidth = 1 + Math.random(); const x = Math.random() * W, y = Math.random() * H, a = Math.random() * Math.PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 10, y + Math.sin(a) * 10); g.stroke(); }
  g.fillStyle = EXP_COLORS[name] || '#8a7a5a'; g.fillRect(0, 0, W, 10);
  typeIcon(g, name, 92, H * 0.58, 76);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = INK.text; g.font = '700 76px "Kaiti SC", "STKaiti", "KaiTi", serif'; g.fillText(name, 158, H * 0.54);
  g.fillStyle = INK.sub; g.font = '34px "Songti SC", "STSong", serif'; g.fillText(`${count} 张 · 点一下看`, 160, H * 0.86);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const card = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16 }));
  face.rotation.x = -TILT; face.position.set(0, (CH / 2) * Math.cos(TILT), (CH / 2) * Math.sin(TILT));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), new THREE.MeshLambertMaterial({ color: 0xf3eee2 }));
  back.rotation.set(TILT, Math.PI, 0); back.position.set(0, (CH / 2) * Math.cos(TILT), -(CH / 2) * Math.sin(TILT));
  for (const m of [face, back]) { m.castShadow = m.receiveShadow = true; card.add(m); }
  card.userData.face = face;
  return card;
}

/** 实验格里的一本活页小书：站着、书脊朝外，同书架上的课本一个样式（小一号）；点它翻开书里那一张 */
function leafBook(L, T, stamp) {
  const b = L.b;
  const pages = new THREE.MeshLambertMaterial({ color: 0xf1ebde });
  const side = new THREE.MeshLambertMaterial({ color: b.side });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(LEAF_W, T, LEAF_H), [pages, side, side, side, pages, pages]);
  mesh.castShadow = mesh.receiveShadow = true;
  const tex = new THREE.CanvasTexture(leafSpineTexture(L, T, stamp)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const spine = new THREE.Mesh(new THREE.PlaneGeometry(T, LEAF_H), new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.14 }));
  spine.quaternion.copy(Q_SPINE); spine.position.set(-LEAF_W / 2 - 0.0008, 0, 0);
  const g = new THREE.Group(); g.add(mesh, spine);
  g.userData = { lesson: L, b, hv: 0 };
  return g;
}

/** 活页小书的书脊：这科的颜色打底（和课本一个底色系）、顶上一道这一类的色带（和格口标签牌一个色）；竖排楷体活页标题，下端留出让标签牌挡的那一截写册名 */
function leafSpineTexture(L, T, stamp) {
  const b = L.b, Hpx = 1024, Wpx = Math.max(44, Math.round((Hpx * T) / LEAF_H));
  const c = document.createElement('canvas'); c.width = Wpx; c.height = Hpx;
  const g = c.getContext('2d');
  g.fillStyle = '#' + b.side.toString(16).padStart(6, '0'); g.fillRect(0, 0, Wpx, Hpx);
  g.fillStyle = EXP_COLORS[stamp] || '#8a7a5a'; g.fillRect(0, 14, Wpx, 52);          // 顶上类型色带：一整格都是这一类，书脊上也认得出
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, Wpx, 14); g.fillRect(0, Hpx - 14, Wpx, 14);          // 上下两道装订的深色
  g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, 14, Math.max(2, Math.round(Wpx * 0.07)), Hpx - 28);          // 左侧高光竖条：小书也立得起来
  g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(Wpx - Math.max(2, Math.round(Wpx * 0.06)), 14, Math.max(2, Math.round(Wpx * 0.06)), Hpx - 28);
  const col = new THREE.Color(b.side), lum = 0.299 * col.r + 0.587 * col.g + 0.114 * col.b;
  g.fillStyle = lum > 0.55 ? INK.text : '#f4efe2';          // 底色深浅挑字的颜色
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const put = (str, y0, size, bold) => { g.font = `${bold ? '700 ' : ''}${size}px "Kaiti SC", "STKaiti", "KaiTi", serif`; let y = y0; for (const ch of str) { if (ch === ' ') { y += size * 0.4; continue; } g.fillText(ch, Wpx / 2, y); y += size * 1.16; } return y; };
  const bottom = Hpx - 250;          // 下端那一截标签牌挡得住：写了册名也不亏（这科的颜色已经替它报过名了）
  const size = Math.max(36, Math.min(Wpx - 12, 84, Math.floor((bottom - 96) / Math.max(1, L.title.length) / 1.16)));          // 标题长短不齐：字号缩到刚好装下，实在放不下才截断
  const y = put(L.title.slice(0, Math.floor((bottom - 96) / (size * 1.16))), 96, size, true);
  put(b.vol, y + 30, Math.max(26, Math.round(Wpx * 0.34)), false);          // 册名垫在书脊下端
  return c;
}

/** 书脊的字：楷体书名（大）＋小字册名，一个字一行竖着排；底是这本书侧面的颜色，上下两道装订的深色 */
function spineTexture(b, T) {
  const Hpx = 1024, Wpx = Math.max(36, Math.round((Hpx * T) / BOOK_H));
  const c = document.createElement('canvas'); c.width = Wpx; c.height = Hpx;
  const g = c.getContext('2d');
  g.fillStyle = '#' + b.side.toString(16).padStart(6, '0'); g.fillRect(0, 0, Wpx, Hpx);
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, Wpx, 18); g.fillRect(0, Hpx - 18, Wpx, 18);
  g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, 18, Math.max(2, Math.round(Wpx * 0.07)), Hpx - 36);          // 左侧高光竖条（规范④书脊）：有它书脊才立得起来
  g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(Wpx - Math.max(2, Math.round(Wpx * 0.06)), 18, Math.max(2, Math.round(Wpx * 0.06)), Hpx - 36);          // 右缘一道内阴影：厚度
  const col = new THREE.Color(b.side), lum = 0.299 * col.r + 0.587 * col.g + 0.114 * col.b;
  g.fillStyle = lum > 0.55 ? INK.text : '#f4efe2';          // 底色深浅挑字的颜色
  g.textAlign = 'center'; g.textBaseline = 'middle';
  let y = 150;          // 从书脊上端往下写（现代课本的书脊字就是从上往下排的）：下端留着，不进标签牌挡住的那一截
  const put = (str, size, bold) => { g.font = `${bold ? '700 ' : ''}${size}px "Kaiti SC", "STKaiti", "KaiTi", serif`; for (const ch of str) { if (ch === ' ') { y += size * 0.45; continue; } g.fillText(ch, Wpx / 2, y + size / 2); y += size * 1.2; } };
  put(b.subject, Math.round(Wpx * 0.8), true);
  y += 24;
  put(b.vol, Math.max(14, Math.round(Wpx * 0.5)), false);
  return new THREE.CanvasTexture(c);
}

// ================= 每一科的那件东西（底面落在 y = 0；userData.tick(dt, hot, time)：hot = 0 平时，1 指着它） =================

function compassThing() {
  const group = new THREE.Group(), compass = new THREE.Group(); group.add(compass);
  const finish = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const brass = finish(0xd5a458, 0.60, 0.36), steel = finish(0xc4d0d4, 0.64, 0.32), enamel = finish(0x194e52, 0.18, 0.4);
  const pin = finish(0x483d33, 0.42, 0.48), axis = new THREE.Vector3(0, 1, 0);
  const rod = (parent, start, end, base, tip, material, facets = 16) => {
    const from = new THREE.Vector3(...start), to = new THREE.Vector3(...end), direction = to.clone().sub(from);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(tip, base, direction.length(), facets), material);
    mesh.position.copy(from).lerp(to, 0.5); mesh.quaternion.setFromUnitVectors(axis, direction.normalize());
    mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh);
  };
  compass.position.set(-0.025, 0, -0.10); compass.rotation.y = -0.34;
  const leg = sign => {
    const joint = new THREE.Group(); compass.add(joint); joint.rotation.y = sign * 0.38;
    rod(joint, [0,0.026,0], [0,0.019,0.196], 0.014, 0.012, brass, 6);
    rod(joint, [0,0.019,0.19], [0,0.012,0.258], 0.013, 0.009, sign > 0 ? enamel : steel);
    rod(joint, [0,0.012,0.255], [0,0.002,0.30], 0.009, 0.0009, sign > 0 ? pin : steel);
    return joint;
  };
  leg(-1); const pencil = leg(1);
  rod(compass, [0,0.026,-0.069], [0,0.026,0], 0.012, 0.013, enamel);
  for (const depth of [-0.056,-0.044,-0.032]) rod(compass, [0,0.026,depth], [0,0.026,depth+0.003], 0.013, 0.013, brass);
  rod(compass, [0,0,0], [0,0.048,0], 0.029, 0.029, brass, 32);
  rod(compass, [0,0.048,0], [0,0.051,0], 0.019, 0.017, enamel, 32);
  rod(compass, [0,0.051,0], [0,0.056,0], 0.007, 0.006, steel);
  group.userData.tick = (_dt, hot) => { pencil.rotation.y = 0.38 + hot * 0.16; };
  return group;
}

/**
 * 物理：一块玻璃三棱镜立在纸上，一束白光从后面斜着照过来，从另一边出来散开成彩虹，落在纸上、桌上。
 * 光路按折射定律在桌面这个平面里算（进、出两个面各折射一次）；色散夸大了十几倍，颜色才分得开——红光偏折最少、紫光最多，顺序和真的一样。
 * 指着它：三棱镜来回转几度，彩虹跟着摆（入射角变了，偏折也变了）。
 */
function prismThing() {
  const g = new THREE.Group(), s = 0.17, hh = (s * Math.sqrt(3)) / 2, L = 0.11;
  const P = [[-s / 2, hh / 3], [s / 2, hh / 3], [0, (-2 * hh) / 3]];          // 三角形的三个角（x, z），中心在原点：底边在前、顶角朝后——光往底边那边偏，彩虹落到前面空着的桌面上
  const shape = new THREE.Shape(P.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);          // 立起来：y 从 0 到 L
  const body = new THREE.Group(); g.add(body);
  const prism = inked(new THREE.Mesh(geo, glass2({ tint: 0xeef6ff, base: 0.07, rim: 0.5, band: 0.6 })), { width: 1.1, color: 0x5d7f95, opacity: 0.85 });
  prism.renderOrder = 9; prism.castShadow = false; body.add(prism);

  // 三条边：外法线朝外
  const edges = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => {
    const A = P[a], B = P[b], mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2, tx = B[0] - A[0], tz = B[1] - A[1], l = Math.hypot(tx, tz);
    let nx = tz / l, nz = -tx / l; if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
    return { A, B, n: [nx, nz] };
  });
  const refract = (d, n, eta) => { const ci = -(d[0] * n[0] + d[1] * n[1]), k = 1 - eta * eta * (1 - ci * ci); if (k < 0) return null; const f = eta * ci - Math.sqrt(k); return [eta * d[0] + f * n[0], eta * d[1] + f * n[1]]; };
  const hitEdge = (o, d, skip) => {
    let best = null;
    edges.forEach((e, i) => {
      if (i === skip) return;
      const ex = e.B[0] - e.A[0], ez = e.B[1] - e.A[1], den = d[0] * ez - d[1] * ex; if (Math.abs(den) < 1e-9) return;
      const t = ((e.A[0] - o[0]) * ez - (e.A[1] - o[1]) * ex) / den, u = ((e.A[0] - o[0]) * d[1] - (e.A[1] - o[1]) * d[0]) / den;
      if (t > 1e-6 && u >= 0 && u <= 1 && (!best || t < best.t)) best = { t, i, p: [o[0] + d[0] * t, o[1] + d[1] * t] };
    });
    return best;
  };
  const nOf = (nm) => 1.5 + (12000 / (nm * nm)) * 3.2;          // 柯西公式，色散夸大到真的玻璃的十几倍（红紫两端差 20° 左右，真的冕牌玻璃只差一两度）
  // 一条光（三棱镜自己的坐标）：从左侧面上的 at（0…1）进去，方向角 a；返回进点、出点、出射方向
  const LEFT = 2;          // 边 2→0：左侧面
  const one = (a, nm, at) => {
    const e = edges[LEFT], p = [e.A[0] + (e.B[0] - e.A[0]) * at, e.A[1] + (e.B[1] - e.A[1]) * at], d = [Math.cos(a), Math.sin(a)];
    const di = refract(d, e.n, 1 / nOf(nm)); if (!di) return null;
    const hit = hitEdge(p, di, LEFT); if (!hit) return null;
    const ni = edges[hit.i].n, dout = refract(di, [-ni[0], -ni[1]], nOf(nm)); if (!dout) return null;
    return { p, q: hit.p, d: dout };
  };
  // 七种色光的分界（纳米）和颜色：红 橙 黄 绿 蓝 靛 紫
  const BOUND = [700, 645, 595, 555, 505, 462, 427, 400];
  const COLS = ['#e8352e', '#f28a1e', '#f2cf26', '#3fb54a', '#2f8fdc', '#3d4fc4', '#8a3fd0'].map((c) => new THREE.Color(c));
  const PSI = 74 * D2R, A_IN = 52 * D2R, LEN_IN = 0.62, LEN_OUT = 0.5, BEAM = 0.04;          // 三棱镜转了多少、白光从哪个方向来（从左后方斜着照过来，擦过那摞书后面）、光带多长多宽

  // 光带：几块平铺在桌面上的四边形（白光一块、白光外面一圈淡淡的光晕、玻璃里一块、七种色光各一块），沿长度方向淡入淡出
  const NQ = 10, pos = new Float32Array(NQ * 12), uv = new Float32Array(NQ * 8), col = new Float32Array(NQ * 12), alp = new Float32Array(NQ * 4);
  const geoR = new THREE.BufferGeometry(), index = [];
  for (let qd = 0; qd < NQ; qd++) { const o = qd * 4; index.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  geoR.setIndex(index);
  geoR.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geoR.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geoR.setAttribute('color', new THREE.BufferAttribute(col, 3)); geoR.setAttribute('alpha', new THREE.BufferAttribute(alp, 1));
  const matR = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0.7 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 color; attribute float alpha; varying vec3 vC; varying float vA; varying vec2 vUv; void main(){ vC = color; vA = alpha; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform float uK; varying vec3 vC; varying float vA; varying vec2 vUv; void main(){ float side = smoothstep(0.0, 0.35, min(vUv.y, 1.0 - vUv.y) * 2.0); gl_FragColor = vec4(vC, vA * side * uK); }',
  });
  const rays = new THREE.Mesh(geoR, matR); rays.renderOrder = 4; rays.raycast = () => {}; rays.frustumCulled = false; g.add(rays);
  const rot = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)];          // 桌面上转 a（从 +x 转向 +z）
  const quad = (qd, pts, c, a, vs) => {
    pts.forEach((p, i) => { pos.set([p[0], 0.0022, p[1]], qd * 12 + i * 3); col.set([c.r, c.g, c.b], qd * 12 + i * 3); alp[qd * 4 + i] = a[i]; uv.set([i === 1 || i === 2 ? 1 : 0, vs[i]], qd * 8 + i * 2); });
  };
  const WHITE = new THREE.Color(1, 0.99, 0.94);
  const lay = (psi) => {
    body.rotation.y = -psi;          // three 的 rotation.y 是从 +z 转向 +x，和上面 rot 的方向相反
    const a = A_IN - psi, half = BEAM / 2 / s;          // 光进来的方向（三棱镜自己的坐标）；光束宽度换算成左侧面上的一段
    const W = (pt) => rot(pt, psi), back = (p, d, l) => [p[0] - d[0] * l, p[1] - d[1] * l], fwd = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
    const din = [Math.cos(a), Math.sin(a)];
    const e0 = one(a, 555, 0.5 - half), e1 = one(a, 555, 0.5 + half);
    if (!e0 || !e1) return;
    quad(0, [W(back(e0.p, din, LEN_IN)), W(back(e1.p, din, LEN_IN)), W(e1.p), W(e0.p)], WHITE, [0, 0, 0.95, 0.95], [0, 1, 1, 0]);          // 白光：从后面淡进来
    const g0 = one(a, 555, 0.5 - half * 2.6), g1 = one(a, 555, 0.5 + half * 2.6);
    if (g0 && g1) quad(9, [W(back(g0.p, din, LEN_IN)), W(back(g1.p, din, LEN_IN)), W(g1.p), W(g0.p)], WHITE, [0, 0, 0.3, 0.3], [0, 1, 1, 0]);          // 光晕
    const r0 = one(a, BOUND[0], 0.5), r7 = one(a, BOUND[7], 0.5);
    if (r0 && r7) quad(1, [W(e0.p), W(e1.p), W(r7.q), W(r0.q)], WHITE, [0.55, 0.55, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5]);          // 玻璃里那一段
    for (let i = 0; i < 7; i++) {
      const A = one(a, BOUND[i], 0.5), B = one(a, BOUND[i + 1], 0.5); if (!A || !B) continue;
      quad(2 + i, [W(A.q), W(B.q), W(fwd(B.q, B.d, LEN_OUT)), W(fwd(A.q, A.d, LEN_OUT))], COLS[i], [1, 1, 0, 0], [i === 0 ? 0 : 0.5, i === 6 ? 1 : 0.5, i === 6 ? 1 : 0.5, i === 0 ? 0 : 0.5]);
    }
    geoR.attributes.position.needsUpdate = geoR.attributes.color.needsUpdate = geoR.attributes.alpha.needsUpdate = geoR.attributes.uv.needsUpdate = true;
  };
  lay(PSI);
  let wob = 0;
  g.userData.tick = (dt, hot, t) => {
    matR.uniforms.uK.value = 0.62 + 0.38 * Math.min(1, hot);
    const w = Math.min(1, hot) * Math.sin(t * 1.6) * 4 * D2R;
    if (Math.abs(w - wob) > 1e-4) { wob = w; lay(PSI + w); }
  };
  g.userData.body = body;          // 取景只框三棱镜本身（光带淡进淡出，不用框进去）
  return g;
}

/** 化学：一只锥形瓶，瓶里是蓝色的硫酸铜溶液。指着它：瓶子轻轻画圈（振荡），液面跟着晃 */
function flaskThing() {
  const g = new THREE.Group(), all = new THREE.Group(), body = new THREE.Group(); g.add(all); all.add(body); all.scale.setScalar(1.2);          // 比 100 毫升的瓶子大一号，和地球仪、三棱镜看起来一样有分量
  const prof = [[0, 0.0015], [0.064, 0.0015], [0.07, 0.006], [0.0705, 0.013], [0.027, 0.124], [0.019, 0.137], [0.019, 0.181], [0.0225, 0.184], [0.0225, 0.189], [0.017, 0.189]];
  const glass = glassEdge(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64), glass2({ tint: 0xeaf6fb })), 0.0008);
  glass.renderOrder = 9; body.add(glass);
  const LV = 0.062, rAt = (y) => 0.0705 - (y - 0.013) * (0.0435 / 0.111) - 0.0018;          // 液面高度；瓶壁里面在这个高度的半径
  const lprof = [[0, 0.004], [0.0625, 0.004], [0.0675, 0.012], [rAt(LV), LV]];
  const liqM = water2({ color: 0x2a8de0, base: 0.6, rim: 0.3 });
  const liquid = new THREE.Mesh(new THREE.LatheGeometry(lprof.map(([r, y]) => new THREE.Vector2(r, y)), 64), liqM); liquid.renderOrder = 8; body.add(liquid);
  const surf = new THREE.Mesh(new THREE.CircleGeometry(rAt(LV), 48), water2({ color: 0x4aa2ea, base: 0.7, rim: 0.2 })); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 8.5;
  const surfG = new THREE.Group(); surfG.position.y = LV; surfG.add(surf); all.add(surfG);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.075, 40), new THREE.MeshBasicMaterial({ color: 0x1e5f9c, transparent: true, opacity: 0.12, depthWrite: false }));          // 蓝色溶液透过来的一点淡蓝的影子
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(0.012, 0.0008, 0.01); all.add(shadow);
  let ph = 0, amp = 0;
  g.userData.tick = (dt, hot) => {
    amp += (Math.min(1, hot) - amp) * Math.min(1, dt * 4); ph += dt * 6.5;
    const ax = new THREE.Vector3(Math.cos(ph), 0, Math.sin(ph));
    body.quaternion.setFromAxisAngle(ax, amp * 0.05);          // 瓶子绕一个小圈
    surfG.position.y = LV + amp * 0.002;
    surfG.quaternion.setFromAxisAngle(ax, -amp * 0.09);          // 液面落后半拍，往反方向斜
  };
  return g;
}

/**
 * 生物：一台老式的学生显微镜——乌黑的镜身、黄铜的调焦旋钮，载物台上压着一片玻璃标本；底下的反光镜仰起来，正好对着窗。
 * 指着它：调焦的旋钮转起来，镜筒轻轻一沉（对上焦了），反光镜把窗光一收，亮起来。
 */
function microscopeThing() {
  const g = new THREE.Group(), tubeG = new THREE.Group();
  const finish = (color, metalness, roughness) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const enamel = finish(0x23282c, 0.14, 0.42), brass = finish(0xc69a4c, 0.62, 0.32), steel = finish(0xc4d0d4, 0.58, 0.3), pale = finish(0xe8f0e6, 0.16, 0.5);
  const put = (geo, mat, p, parent = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  put(new THREE.CylinderGeometry(0.058, 0.064, 0.014, 36), enamel, [0, 0.007, 0]).scale.z = 1.7;          // 鹅卵石形的底座
  put(new THREE.CylinderGeometry(0.013, 0.013, 0.078, 18), enamel, [0, 0.053, -0.066]);          // 立柱
  const arm = new THREE.Group(); arm.position.set(0, 0.092, 0.022); arm.rotation.y = -Math.PI / 2; g.add(arm);          // 弓形的镜臂：一段四分之一圆弧，从立柱顶弯到镜筒背后
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 14, 30, Math.PI / 2), enamel);
  arc.rotation.z = Math.PI / 2; arc.castShadow = arc.receiveShadow = true; arm.add(arc);
  put(new THREE.CylinderGeometry(0.0145, 0.0145, 0.02, 20), brass, [0, 0.18, 0.022]);          // 镜臂顶上那颗铜套：镜筒从这里穿过去
  tubeG.position.set(0, 0, 0.022); g.add(tubeG);
  put(new THREE.CylinderGeometry(0.0125, 0.0125, 0.076, 20), enamel, [0, 0.158, 0], tubeG);          // 镜筒
  put(new THREE.CylinderGeometry(0.0148, 0.0136, 0.026, 20), steel, [0, 0.209, 0], tubeG);          // 目镜
  put(new THREE.CylinderGeometry(0.0092, 0.0056, 0.02, 18), brass, [0, 0.109, 0], tubeG);          // 物镜（对着标本的小铜鼻子）
  put(new THREE.BoxGeometry(0.062, 0.005, 0.056), enamel, [0, 0.083, 0.022]);          // 载物台
  put(new THREE.BoxGeometry(0.028, 0.002, 0.034), pale, [0.003, 0.0865, 0.022]);          // 台上一片玻璃标本（微偏一点）
  for (const sx of [-1, 1]) put(new THREE.BoxGeometry(0.006, 0.0016, 0.014), steel, [0.003 + sx * 0.011, 0.0872, 0.022]);          // 两枚小压片夹
  put(new THREE.CylinderGeometry(0.0024, 0.0024, 0.044, 10), brass, [0, 0.036, 0.022]);          // 反光镜的小轴
  const mirMat = new THREE.MeshStandardMaterial({ color: 0xcfe4f2, metalness: 0.85, roughness: 0.12, emissive: 0xbfd9ff, emissiveIntensity: 0.05 });
  const mir = new THREE.Mesh(new THREE.CircleGeometry(0.016, 32), mirMat);
  mir.rotation.x = -50 * D2R; mir.position.set(0, 0.056, 0.022); mir.castShadow = true; g.add(mir);
  const knobs = [];
  for (const sx of [-1, 1]) {          // 调焦旋钮：镜臂两侧各一，一截黄铜的轴（套在外组里，转的是轴自己）
    const k = new THREE.Group(); k.position.set(sx * 0.022, 0.115, -0.058); k.rotation.z = Math.PI / 2; g.add(k);
    knobs.push(put(new THREE.CylinderGeometry(0.015, 0.015, 0.011, 22), brass, [0, 0, 0], k));
  }
  g.rotation.y = -0.42;          // 斜着摆：正面朝左前方，反光镜仰起来正对着窗
  let k = 0, spin = 0;
  g.userData.tick = (dt, hot) => {
    k += (Math.min(1, hot) - k) * Math.min(1, dt * 4);
    spin += dt * (0.25 + k * 5.5);
    for (const kn of knobs) kn.rotation.y = spin;
    tubeG.position.y = -k * 0.005;          // 镜筒轻轻一沉：对上焦了
    mirMat.emissiveIntensity = 0.05 + k * 0.55;          // 反光镜把窗光一收，亮了
  };
  return g;
}

/**
 * 地理：一个复古的桌面地球仪——胡桃木底座、黄铜子午圈；球面就是地理世界那颗地球（同一张地形图），按此刻真实的太阳分出昼夜，夜里那一半亮着城市灯光
 * （NASA 2016 年合成，同地理世界）。在桌上：一半是窗光照出来的样子，一半是它自己的昼夜（nowK）；飞去地理世界时全按此刻的昼夜亮起来，外面一圈淡蓝的大气。
 * 指着它慢慢转。userData：ball（连地轴倾斜的那一层，飞走时整个拿走）、R、bake()、glow(k)、tick。
 */
function deskGlobe() {
  const g = new THREE.Group(), R = 0.088, EPS = 23.5 * D2R, HC = 0.152, RM = R * 1.13;
  const AXIS = new THREE.Vector3(Math.sin(EPS), Math.cos(EPS), 0), C0 = new THREE.Vector3(0, HC, 0), TILT = new THREE.Quaternion().setFromUnitVectors(Y, AXIS);
  const { day, night } = earthMaps();          // 和地理世界的地球同一份贴图：接过去时不用再下、再传显卡
  const sub = subsolar(new Date());
  const U = { sunL: { value: new THREE.Vector3(...ll2v(sub.lat, sub.lon)) }, nightMap: { value: night }, nowK: { value: 0.55 } };
  const ballMat = new THREE.MeshStandardMaterial({ map: day, roughness: 0.5, metalness: 0, transparent: true });          // 透明那一队里画：排在夜色的幕后面
  ballMat.fog = false;          // 暗成夜空时桌子没进雾里，这颗球不能跟着没进去
  ballMat.onBeforeCompile = (sh) => {          // 昼夜、城市灯光、晨昏线一道暖光：和地理世界的地球同一个算法（球自己的坐标里算，跟着球转）
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjN;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvObjN = objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vObjN; uniform vec3 sunL; uniform sampler2D nightMap; uniform float nowK;').replace('#include <opaque_fragment>', `{
      float d = dot(normalize(vObjN), normalize(sunL)), dayK = smoothstep(-0.08, 0.22, d);
      vec3 dayC = diffuseColor.rgb * (0.06 + 1.1 * max(d, 0.0));
      vec3 nightC = diffuseColor.rgb * vec3(0.03, 0.04, 0.07) + texture2D(nightMap, vMapUv).rgb * vec3(1.0, 0.78, 0.48) * 1.6;
      vec3 nowC = mix(nightC, dayC, dayK) + diffuseColor.rgb * vec3(0.9, 0.38, 0.15) * 0.18 * exp(-pow(d / 0.09, 2.0));
      outgoingLight = mix(outgoingLight, nowC, nowK);
    }
    #include <opaque_fragment>`);
  };
  ballMat.customProgramCacheKey = () => 'deskglobe';
  const brass = new THREE.MeshStandardMaterial({ color: 0xc69a4c, metalness: 0.55, roughness: 0.34, emissive: 0x3a2a10, emissiveIntensity: 0.25 });
  const walnut = new THREE.MeshStandardMaterial({ color: 0x5b3a25, roughness: 0.48, metalness: 0 });
  // 底座：车出来的胡桃木，顶上一截铜柱托着子午圈
  const prof = [[0, 0], [0.047, 0], [0.05, 0.004], [0.046, 0.011], [0.032, 0.017], [0.018, 0.026], [0.012, 0.038], [0.0135, 0.042], [0, 0.042]].map(([r, y]) => new THREE.Vector2(r, y));
  const base = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), walnut); base.castShadow = base.receiveShadow = true; g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.006, HC - RM - 0.042 + 0.002, 16), brass); stem.position.y = 0.042 + (HC - RM - 0.042) / 2; stem.castShadow = true; g.add(stem);
  // 子午圈：一整圈黄铜，在地轴所在的那个竖直面里；两极各一根铜钉穿进球里
  const tilt = new THREE.Group(); tilt.position.copy(C0); tilt.quaternion.copy(TILT); g.add(tilt);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RM, 0.0028, 12, 120), brass); ring.castShadow = true; g.add(ring); ring.position.copy(C0); ring.quaternion.copy(TILT);
  for (const sg of [-1, 1]) { const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, RM - R + 0.004, 10), brass); pin.position.copy(C0).addScaledVector(AXIS, sg * (R + (RM - R) / 2)); pin.quaternion.copy(TILT); g.add(pin); }
  const spin = new THREE.Group(); tilt.add(spin);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), ballMat); ball.castShadow = true; ball.receiveShadow = true; ball.renderOrder = 60; spin.add(ball);
  // 大气：背面一层往外晕的淡蓝（飞起来才亮）
  const haloM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false, uniforms: { k: { value: 0 } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float r = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(0.36, 0.58, 0.95), pow(r, 2.6) * 0.75 * k); }' });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.1, 64, 40), haloM); halo.raycast = () => {}; halo.renderOrder = 61; tilt.add(halo);
  g.rotation.y = -0.85;          // 斜着摆：从镜头看过去，子午圈是一道斜着的弧，不是绕着球的一圈
  spin.rotation.y = (-90 - 110) * D2R + 0.85;          // 桌上：亚洲这一面朝着屋里
  Object.assign(g.userData, {
    ball: tilt, R, slot: { p: C0.clone(), q: TILT.clone() },          // 球在铜圈里的位置、朝向（底座自己的坐标）：从地理世界回来时落回这里
    bake() { tilt.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(Y, spin.rotation.y)); spin.rotation.y = 0; },          // 球自己转过的并进外面那一层
    glow(k) { U.nowK.value = 0.55 + 0.45 * k; haloM.uniforms.k.value = k; },
    tick(dt, hot) { spin.rotation.y += dt * (0.05 + hot * 0.7); },
  });
  return g;
}

/** 下一张还没做的活页：上次那本书里、上次那张之后的第一张；没有就从第一本书开始。 */
function nextLesson(books, last) {
  const ids = books.map((b) => b.id);
  const order = last && ids.includes(last.book) ? [last.book, ...ids.filter((id) => id !== last.book)] : ids;
  for (const bid of order) {
    const c = getBook(bid);
    const spots = [...new Map(c.spots.map((s) => [s.lesson, s])).values()].sort((a, b) => a.page - b.page);
    const after = last && last.book === bid ? spots.filter((s) => s.page >= last.page && s.lesson !== last.lesson) : spots;
    const s = after.find((x) => !stamps.has(x.lesson)) || spots.find((x) => !stamps.has(x.lesson));
    if (s) {
      const L = c.lessons[s.lesson];
      return { href: `${bookHref(bid)}#live=${s.lesson}`, title: L.title, where: `${c.full} · ${L.fig} · ${L.sec}` };
    }
  }
  return null;
}

/** 搜索：所有书的章、节标题 + 所有活页 */
function searchBox(books, manifests) {
  const entries = [];
  for (const b of books) {
    const c = getBook(b.id), man = manifests[b.id];
    for (const ch of man.chapters) {
      if (ch.page != null) entries.push({ kind: '章', title: ch.title, where: b.full, href: `${bookHref(b.id)}#p=${ch.page}` });
      for (const s of ch.sections) if (s.page != null) entries.push({ kind: '节', title: s.title.replace(/^第.节\s*/, ''), where: `${b.full} · ${ch.title}`, href: `${bookHref(b.id)}#p=${s.page}` });
    }
    for (const [id, L] of Object.entries(c.lessons)) entries.push({ kind: '活页', title: L.title, where: `${b.full} · ${L.fig} · ${L.sec}`, cap: L.cap || '', href: `${bookHref(b.id)}#live=${id}`, done: stamps.has(id) });          // cap：课本图题，搜得到但不显示
  }
  const input = h('input', { type: 'search', placeholder: '搜一节课或一张活页，比如“凸透镜”“电解水”' });
  const list = h('div', { class: 'search-list', hidden: true });
  input.addEventListener('input', () => {
    const q = input.value.trim();
    list.innerHTML = '';
    if (!q) { list.hidden = true; return; }
    const hits = entries.filter((e) => e.title.includes(q) || e.where.includes(q) || e.cap?.includes(q)).sort((a, b) => (a.kind === '活页' ? -1 : 0) - (b.kind === '活页' ? -1 : 0)).slice(0, 10);
    for (const e of hits) list.append(h('a', { href: e.href, class: 'search-item' }, h('i', { class: `k k-${e.kind}` }, e.kind), h('b', {}, e.title), h('span', {}, e.where)));
    if (!hits.length) list.append(h('div', { class: 'search-empty' }, '没有找到。试试换个词。'));
    list.hidden = false;
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') list.querySelector('a')?.click(); });
  return h('div', { class: 'home-search' }, input, list);
}

/** 活页总览：按科目、按书、按章节排的活页卡片，缩略图截取课本上的原图 */
function openOverview(books, manifests, subjects, pagesOk) {
  const body = h('div', { class: 'ov-body' });
  const tabs = h('div', { class: 'ov-tabs' });
  const show = (bid) => {
    body.innerHTML = '';
    body.scrollTop = 0;
    tabs.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x.dataset.id === bid));
    const c = getBook(bid), man = manifests[bid];
    const seen = new Set();
    for (const ch of man.chapters) {
      const end = man.chapters[man.chapters.indexOf(ch) + 1]?.page ?? man.pageCount;
      const spots = c.spots.filter((s) => s.page >= (ch.page ?? 0) && s.page < end && !seen.has(s.lesson) && seen.add(s.lesson));
      if (!spots.length) continue;
      body.append(h('h3', {}, ch.title));
      body.append(h('div', { class: 'ov-grid' }, spots.map((s) => {
        const L = c.lessons[s.lesson], [x0, y0, x1, y1] = s.bbox, PW = man.pageSize[0], PH = man.pageSize[1];
        const thumb = h('div', { class: pagesOk[bid] ? 'ov-thumb' : 'ov-thumb nopage' }, pagesOk[bid] ? null : L.fig);
        if (pagesOk[bid]) Object.assign(thumb.style, {
          backgroundImage: `url(${c.base}hi/${String(s.page).padStart(3, '0')}.jpg)`,
          backgroundSize: `${(PW / (x1 - x0)) * 100}% auto`,
          backgroundPosition: `${(x0 / (PW - (x1 - x0))) * 100}% ${(y0 / (PH - (y1 - y0))) * 100}%`,
          aspectRatio: `${x1 - x0} / ${y1 - y0}`,
        });
        return h('a', { class: 'ov-card', href: `${bookHref(bid)}#live=${s.lesson}` }, thumb,
          h('b', {}, L.title), h('span', {}, `${L.fig} · 第 ${s.page - man.pageOffset} 页`), stamps.has(s.lesson) ? h('i', { class: 'ov-done' }, '已做') : null);
      })));
    }
  };
  // 标签按科目分组：人教版 物理［八年级上册 八年级下册 九年级全一册］ 人教版 化学［九年级上册 九年级下册］
  for (const s of subjects) {
    tabs.append(h('span', { class: 'ov-subj', style: `--c:${s.color}` }, `${s.publisher} ${s.name}`));
    for (const b of s.books) tabs.append(h('button', { 'data-id': b.id, style: `--c:${s.color}`, onclick: () => show(b.id) }, b.vol));
  }
  const sheet = h('div', { id: 'overview' },
    h('div', { class: 'ov-paper' },
      h('div', { class: 'ov-head' }, h('h2', {}, '活页总览'), tabs, h('button', { class: 'ov-close', onclick: () => sheet.remove() }, '合上 ×')),
      body));
  const close = (e) => { if (e.key === 'Escape') { sheet.remove(); removeEventListener('keydown', close); } };
  addEventListener('keydown', close);
  document.body.append(sheet);
  show(subjects[0].books[0].id);
}

// 左下角的作者小签：公众号头像 + 名字；悬停（手机上点一下）展开二维码。只放在首页，书里和活页里不打扰。
/** 左下角那一行：几样东西排成一行，中间用“·”隔开 */
function homeLine(...items) {
  const kids = [];
  for (const it of items.filter(Boolean)) { if (kids.length) kids.push(h('i', { class: 'home-sep' + (it.classList?.contains('home-offline') ? ' home-offline' : ''), 'aria-hidden': 'true' }, '·')); kids.push(it); }          // 分隔点跟着后面那一项：手机上藏“下载离线版”时连点一起藏
  return h('nav', { class: 'home-line', 'aria-label': '关于、反馈与下载' }, ...kids);
}

function authorCard() {
  const card = h('div', { class: 'home-author' },
    h('div', { class: 'author-qr', role: 'dialog', 'aria-label': '公众号二维码' },
      h('img', { src: fileUrl('/brand/gzh-qr.jpg'), width: 132, height: 132, alt: '德里克的 AI 教学实验室 公众号二维码' }),
      h('p', {}, '新的活页、新的尝试，都在这里分享'),
      h('p', {}, '使用中遇到问题，或想交流 AI 教学，欢迎联系我。'),
      h('small', {}, '微信扫一扫，或在微信里长按识别')),
    h('button', { class: 'author-chip', 'aria-expanded': 'false', onclick: (e) => { e.stopPropagation(); toggle(); } },
      h('img', { src: fileUrl('/brand/gzh-avatar.jpg'), width: 30, height: 30, alt: '' }),
      h('span', {}, h('b', {}, '德里克的 AI 教学实验室'), h('small', {}, '用 AI 做真实的教学实践，一起探索未来教育'))));
  const toggle = (open = !card.classList.contains('open')) => {
    card.classList.toggle('open', open);
    card.querySelector('.author-chip').setAttribute('aria-expanded', String(open));
  };
  addEventListener('pointerdown', (e) => { if (!card.contains(e.target)) toggle(false); });
  return card;
}
