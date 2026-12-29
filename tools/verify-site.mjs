// NODE_OPTIONS= node tools/verify-site.mjs <本地或线上首页 URL> [改过的课 id…]
// dist/index.html 是本次构建的入口依据。未改动的学科各抽一课。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { requireTool } from './qa-deps.mjs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { FEATURES } from '../src/features.js';
import { books, visibleBooks, lessonsOf, hiddenLessons, root, subjectOf } from './release-books.mjs';

const [base, ...changed] = process.argv.slice(2);
const url = new URL(base);
const { chromium } = requireTool('playwright-core');
const browser = await chromium.launch({
  executablePath: chromium.executablePath(), args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  ...(url.protocol === 'https:' && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}),
});

try {
  const page = await browser.newPage();
  page.setDefaultTimeout(60000);
  const errors = [];
  page.on('pageerror', e => errors.push(page.url() + ' ' + e.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(page.url() + ' ' + msg.text()); });
  const visit = async (book, lesson) => {
    const target = new URL(base);
    target.searchParams.set('release_check', randomUUID());
    if (book) target.searchParams.set('book', book.id);
    if (lesson) target.hash = 'live=' + lesson;
    await page.goto(target.href, { waitUntil: 'domcontentloaded' });
  };
  const ids = visibleBooks.map(b => b.id).sort();
  const subjects = [...new Set(visibleBooks.map(subjectOf))].sort();
  const hidden = books.filter(b => !ids.includes(b.id));
  if (hidden.length) await page.addInitScript(book => {
    localStorage.setItem('livebook.last', JSON.stringify({ book, title: '隐藏书签测试' }));
  }, hidden[0].id);
  const html = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8');
  const entry = html.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/)[1];
  for (const [width, height] of [[390, 844], [1440, 900], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await visit();
    await page.waitForFunction(() => window.__home?.items.length
      && Number(getComputedStyle(document.querySelector('#loader')).opacity) === 0);
    // 书架的封面是推近哪一格才下载哪一格的：挨格推近一遍，每格的封面也验到
    await page.evaluate(async () => {
      for (const cell of __home.cells.filter(c => c.subject)) {
        __home.openCell(cell);
        const books = __home.items.filter(g => g.userData.cell === cell);          // 一科两格（初中、高中）：每格只等自己那几本的封面
        const t0 = Date.now();
        while (!books.every(g => g.userData.coverReady) && Date.now() - t0 < 15000) await new Promise(r => setTimeout(r, 100));
        __home.closeCell(true);
      }
    });
    const shelf = await page.evaluate(() => ({
      ids: __home.items.map(g => g.userData.id).sort(),
      subjects: [...new Set(__home.subjects.map(s => s.name))].sort(),
      covers: __home.items.filter(g => g.userData.coverReady).length,
      overflow: document.documentElement.scrollWidth > innerWidth,
      entries: [...document.querySelectorAll('script[type=module][src]')].map(s => s.getAttribute('src')),
    }));
    assert.deepEqual({ ids: shelf.ids, subjects: shelf.subjects, overflow: shelf.overflow, entries: shelf.entries },
      { ids, subjects, overflow: false, entries: [entry] }, `首页 ${width}×${height}`);
    assert.equal(shelf.covers, ids.length, `${width}×${height} 封面没全就绪`);
    assert.doesNotMatch(await page.locator('#home').innerText(), /隐藏书签测试/);
    console.log(`${width}×${height}：${subjects.join('、')}，${ids.length} 册封面就绪`);
  }

  const offline = page.locator('button.home-offline');
  if (FEATURES.offline) {
    await offline.click();
    assert.deepEqual((await page.locator('.offline-subject-name').allTextContents()).sort(), subjects);
    await offline.click();
  } else assert.equal(await offline.count(), 0);

  // 活页视图（全部类型）：卡片数 === 可见活页总数——同一口径：spots 去重、lesson 条目在、模块在盘、线上藏的去掉
  await page.locator('.home-views [data-view="leaves"]').click();
  await page.waitForSelector('.home-sheet');
  const lvTotal = visibleBooks.reduce((m, b) => m + [...new Set(b.spots.filter(s => b.lessons[s.lesson]).map(s => s.lesson))]
    .filter(id => !hiddenLessons.has(id) && fs.existsSync(path.join(root, 'src/lessons', id + '.js'))).length, 0);
  assert.equal(await page.locator('.home-sheet .ov-card').count(), lvTotal, '活页视图卡数');
  await page.locator('.home-sheet .ov-close').click();
  await page.waitForSelector('.home-sheet', { state: 'detached' });
  // 知识点视图：册页签和书目一致；第一册默认亮着，节卡在、小签深链都是 #live=
  await page.locator('.home-views [data-view="knows"]').click();
  await page.waitForSelector('.home-sheet');
  assert.deepEqual(await page.locator('.home-sheet .ov-tabs button').evaluateAll(es => es.map(e => e.dataset.id).sort()), ids);
  assert.ok((await page.locator('.home-sheet .kn-card').count()) > 0, '知识点节卡一张都没有');
  const chipHrefs = await page.locator('.home-sheet .kn-chip').evaluateAll(es => es.map(e => e.getAttribute('href')));
  assert.ok(chipHrefs.length > 0 && chipHrefs.every(x => /#live=[\w-]+$/.test(x)), '知识点小签深链');
  await page.locator('.home-sheet .ov-close').click();
  await page.waitForSelector('.home-sheet', { state: 'detached' });
  for (const book of hidden) {
    await page.locator('input[type=search]').fill(book.title);
    assert.ok(!(await page.locator('.search-item span').allTextContents()).includes(`${book.publisher || '人教版'} ${book.title}`), book.id);
  }
  // 每册都真正进入阅读器。需要验贴图的课随同该册一起打开。
  const sample = new Set(changed);
  for (const subject of subjects) {
    const lessons = visibleBooks.filter(b => subjectOf(b) === subject).flatMap(lessonsOf);
    assert.ok(lessons.length, subject + ' 没有可抽查的活页');
    if (!lessons.some(id => sample.has(id))) sample.add(lessons[0]);
  }
  for (const book of visibleBooks) {
    const lessons = lessonsOf(book).filter(id => sample.has(id));
    for (const lesson of lessons.length ? lessons : [null]) {
      await visit(book, lesson);
      await page.waitForFunction(id => window.__lb?.live.content.id === id, book.id);
      if (lesson) {
        await page.waitForFunction(id => window.__lb.live.active?.spot.lesson === id && __lb.live.active.inst && !__lb.live.opening, lesson);
        console.log(`${book.title} · ${lesson}`);
      }
      assert.equal(await page.evaluate(() => __lb.textures.source.kind), 'placeholder', book.id);
    }
  }
  for (const book of hidden) {
    await visit(book, lessonsOf(book)[0]);
    await page.waitForFunction(() => window.__home?.items.length && !window.__lb);
  }
  // 没上线的单张活页：书照常打开，这一张打不开
  const hiddenLesson = visibleBooks.flatMap(b => Object.keys(b.lessons).filter(id => hiddenLessons.has(id)).map(id => [b, id]))[0];
  if (hiddenLesson) {
    const [book, id] = hiddenLesson;
    await visit(book, id);
    await page.waitForFunction(bid => window.__lb?.live.content.id === bid, book.id);
    await page.waitForTimeout(1500);
    assert.equal(await page.evaluate(() => window.__lb.live.active?.spot.lesson ?? null), null, `${id} 没上线，不该打开`);
  }
  assert.deepEqual(errors, []);
  console.log(`${ids.length} 册可打开，${hidden.length} 册隐藏，${hiddenLessons.size} 张活页隐藏，${sample.size} 课占位页通过`);
} finally {
  await browser.close();
}
