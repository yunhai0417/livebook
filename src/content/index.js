// 书架：三本书的“会动的图”清单由 tools/gen_content.py 从 PLAN.md 生成；实验代码在 src/lessons/<id>.js，按需加载。
import books from './books.json';
import OFF from 'virtual:offline';
import { FEATURES } from '../features.js';

const modules = import.meta.glob('../lessons/*.js');

const showDrafts = new URLSearchParams(location.search).has('draft');
export const BOOK_IDS = OFF?.bookIds ?? Object.keys(books).filter((id) =>
  (import.meta.env.DEV || !FEATURES.hiddenBooks?.includes(id)) && (!books[id].draft || showDrafts));

// 离线版（U 盘上双击打开）：书的目录、封面这些都打包在 HTML 里（tools/offline_data.mjs）；网站上 OFF 是 null，照常从网址取
export const OFFLINE = !!OFF;
export const OFFLINE_DATA = OFF;
/** 书的目录、页数（public/books/<id>/book.json） */
const manifests = new Map();          // 同一页里每本书只取一次（书桌一开始就取过了，进地理世界不用再等网络）
export const getManifest = async (id) => { if (OFF) return OFF.books[id]; if (!manifests.has(id)) manifests.set(id, fetch(`${books[id].base}book.json`).then((r) => r.json())); return manifests.get(id); };
/** 网站上的文件地址（封面、作者小签的图）；离线版换成打包好的那份 */
export const fileUrl = (p) => OFF?.files[p] ?? p;

// 显示用的书名，前面带版本：“人教版 物理 八年级下册”（以后有别的版本也分得清）
const fullTitle = (b) => `${b.publisher || '人教版'} ${b.title}`;

export function getBook(id) {
  const b = books[id] || books['wuli-8x'] || books[Object.keys(books)[0]];
  const lessons = {};
  for (const [lid, meta] of Object.entries(b.lessons)) {
    const load = modules[`../lessons/${lid}.js`];
    if (!import.meta.env.DEV && !showDrafts && FEATURES.hiddenLessons?.includes(lid)) continue;          // 还没准备好上线的单张活页（features.js）
    if (load) lessons[lid] = { ...meta, load };          // 还没写的实验先不挂出来
  }
  return { ...b, full: fullTitle(b), lessons, spots: b.spots.filter((s) => lessons[s.lesson]), planned: Object.keys(b.lessons).length };
}

// 科目：书名“物理 八年级上册”的前半截。颜色按《书架卡片样式规范》的学科主色（物理蓝、化学紫、生物绿、地理青、数学青蓝），书脊、标签牌、分隔标签全局都用它
export const SUBJECTS = {
  物理: { color: '#1F5C99', side: 0x3568a3 },
  化学: { color: '#6B46A8', side: 0x7553ae },
  地理: { color: '#1F6F63', side: 0x2b766c },
  数学: { color: '#2A8FA8', side: 0x3695ad },
  生物: { color: '#2E8B57', side: 0x3a9161 },
};
const OTHER = { color: '#7a6a4a', side: 0x8a7a5a };
export const subjectOf = (title) => title.split(' ')[0];

export function bookList() {
  return BOOK_IDS.map((id) => {
    const t = books[id].title, [subject, ...rest] = t.split(' ');
    return { id, title: t, full: fullTitle(books[id]), subject, vol: rest.join(' ') || t, publisher: books[id].publisher || '人教版', ...(SUBJECTS[subject] || OTHER) };
  });
}

// Keep public paths stable when the display titles change. PEP = People's Education Press.
const bookPaths = new Map([
  ['wuli-8s', '/physics/pep/grade-8-vol-1'],
  ['wuli-8x', '/physics/pep/grade-8-vol-2'],
  ['wuli-9', '/physics/pep/grade-9'],
  ['wuli-hs1', '/physics/pep/compulsory-1'],
  ['wuli-hs2', '/physics/pep/compulsory-2'],
  ['wuli-hs3', '/physics/pep/compulsory-3'],
  ['wuli-hsx1', '/physics/pep/selective-compulsory-1'],
  ['wuli-hsx2', '/physics/pep/selective-compulsory-2'],
  ['wuli-hsx3', '/physics/pep/selective-compulsory-3'],
  ['huaxue-9s', '/chemistry/pep/grade-9-vol-1'],
  ['huaxue-9x', '/chemistry/pep/grade-9-vol-2'],
  ['huaxue-hs1', '/chemistry/pep/compulsory-1'],
  ['huaxue-hs2', '/chemistry/pep/compulsory-2'],
  ['huaxue-hsx1', '/chemistry/pep/selective-compulsory-1'],
  ['huaxue-hsx2', '/chemistry/pep/selective-compulsory-2'],
  ['huaxue-hsx3', '/chemistry/pep/selective-compulsory-3'],
  ['dili-7s', '/geography/pep/grade-7-vol-1'],
  ['dili-8s', '/geography/pep/grade-8-vol-1'],
  ['dili-8x', '/geography/pep/grade-8-vol-2'],
  ['dili-bx1', '/geography/pep/compulsory-1'],
  ['dili-bx2', '/geography/pep/compulsory-2'],
  ['dili-xb1', '/geography/pep/selective-compulsory-1'],
  ['dili-xb2', '/geography/pep/selective-compulsory-2'],
  ['shuxue-7s', '/math/pep/grade-7-vol-1'],
  ['shuxue-8s', '/math/pep/grade-8-vol-1'],
  ['shuxue-8x', '/math/pep/grade-8-vol-2'],
  ['shengwu-7s', '/biology/pep/grade-7-vol-1'],
  ['shengwu-7x', '/biology/pep/grade-7-vol-2'],
  ['shengwu-8s', '/biology/pep/grade-8-vol-1'],
  ['shengwu-8x', '/biology/pep/grade-8-vol-2'],
  ['shengwu-bx1', '/biology/pep/compulsory-1'],
  ['shengwu-bx2', '/biology/pep/compulsory-2'],
  ['shengwu-xb1', '/biology/pep/selective-compulsory-1'],
  ['shengwu-xb2', '/biology/pep/selective-compulsory-2'],
  ['shengwu-xb3', '/biology/pep/selective-compulsory-3'],
]);

export const bookHref = (id) => OFFLINE ? `?book=${id}` : bookPaths.get(id) ?? `/?book=${id}`;          // 还没定路径的书：照旧用 ?book=
export const shelfHref = () => OFFLINE ? location.pathname : '/';

export function currentBookId() {
  const path = location.pathname.replace(/\/$/, '');
  const legacy = new URLSearchParams(location.search);
  for (const [id, bookPath] of bookPaths) {
    if (!OFFLINE && path === bookPath) return BOOK_IDS.includes(id) ? id : null;          // 线上没放的书：回书桌
  }
  const id = legacy.get('book');
  if (!OFFLINE && bookPaths.has(id)) {
    legacy.delete('book');
    const query = legacy.toString();
    history.replaceState(history.state, '', bookHref(id) + (query ? '?' + query : '') + location.hash);
  }
  return id && BOOK_IDS.includes(id) ? id : null;
}
