// 图12.1-3 探究杠杆的平衡条件（自建版）：装置图归官方 lever，本活页的热点挂在印刷页 106 的实验数据表上；
// 从码架把钩码拖到杠杆的挂点上让杠杆在水平位置平衡，换几种挂法记 3 组数据，从自己的数据里找出 F₁l₁ = F₂l₂。
// 物理模型在 kit/leverBalance.js（转动方程），测试在 tests/leverbalance.test.js。
import { h } from '../ui/Panel.js';
import { buttons, table, note } from './kit/ui.js';
import { draggable } from './kit/interact.js';
import { qaFlow } from './kit/chemlesson.js';
import { LeverBalance } from './kit/leverBalance.js';

const GRID = 0.02;                        // 一格 2 cm
const HOLES = 10;                         // 每侧 10 个挂点
const MAX_STACK = 6;                      // 一个挂点最多叠 6 个
const RACK_N = 12;                        // 码架上 12 个钩码
const PIV_Y = 0.42;                       // 支点高度
const BAR_L = 0.52, BAR_H = 0.03, BAR_T = 0.012;
const RACK_X = -0.37;                     // 码架在左边
const F_HOOK = 0.5;                       // 每个钩码 0.5 N

export default {
  id: 'leverbalance',
  fig: '图12.1-3',
  title: '探究杠杆的平衡条件（自建版）',
  stampText: '探究',
  predict: {
    q: '杠杆左侧距支点 3 格处挂 2 个钩码。<br>要在右侧距支点 2 格处挂几个钩码，杠杆才能在水平位置平衡？',
    hint: '每个钩码重 0.5 N，每格 2 cm',
    options: ['2 个', '3 个', '4 个'],
    answer: 1,
  },
  need: '让杠杆水平平衡 3 次（每次换一种挂法）并记录数据，再从表格里找出平衡条件',
  conclusion: {
    quote: '要使杠杆平衡，需要满足以下条件：动力 × 动力臂 = 阻力 × 阻力臂',
    formula: '<i>F</i><sub>1</sub><i>l</i><sub>1</sub> = <i>F</i><sub>2</sub><i>l</i><sub>2</sub>',
    why: '例如左边 2 个钩码挂在 3 格处：1 N × 0.06 m = 0.06 N·m；右边 3 个钩码挂在 2 格处：1.5 N × 0.04 m = 0.06 N·m，两边相等，杠杆就平衡。力大的一侧力臂要短，力小的一侧力臂要长。',
    src: '课本第 105–106 页 · 第十二章 第1节 杠杆',
  },

  create({ THREE, ink, tag }) {
    const { paint, inked, hull, polyline, arrow } = ink;
    const group = new THREE.Group();
    const model = new LeverBalance({ fHook: F_HOOK, grid: GRID, holes: HOLES });

    // ---- 支架：圆底座、立柱（在杠杆后面）、横轴 ----
    const base = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.014, 28), paint(0x55607a)), 0.002);
    base.position.set(0, 0.007, -0.03);
    const pole = hull(new THREE.Mesh(new THREE.BoxGeometry(0.016, PIV_Y + 0.04, 0.018), paint(0xaab3bf)), 0.002);
    pole.position.set(0, (PIV_Y + 0.04) / 2, -0.045);
    const axle = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 12), paint(0x3b4150)), 0.0018);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(0, PIV_Y, -0.012);
    group.add(base, pole, axle);

    // ---- 杠杆：正面是刻度贴图（每格一条刻线、一个编号、一个挂点小孔） ----
    const pivot = new THREE.Group();
    pivot.position.set(0, PIV_Y, 0);
    group.add(pivot);
    const scaleTex = (() => {
      const W = 2400, H = 140, c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.fillStyle = '#eef1f4'; g.fillRect(0, 0, W, H);
      const pxPerM = W / BAR_L, cx = W / 2;
      g.strokeStyle = '#2a3040'; g.fillStyle = '#2a3040';
      for (let k = -HOLES; k <= HOLES; k++) {
        if (!k) continue;
        const x = cx + k * GRID * pxPerM;
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 34); g.stroke();
        g.font = 'bold 34px PingFang SC, sans-serif'; g.textAlign = 'center';
        g.fillText(String(Math.abs(k)), x, 72);
        g.beginPath(); g.arc(x, 112, 9, 0, Math.PI * 2); g.fillStyle = '#5b6272'; g.fill();
        g.strokeStyle = '#2a3040';
      }
      g.fillStyle = '#2a3040'; g.beginPath(); g.arc(cx, 112, 13, 0, Math.PI * 2); g.fill();
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    })();
    const metal = paint(0xdfe3e8);
    const face = new THREE.MeshToonMaterial({ map: scaleTex, gradientMap: metal.gradientMap });
    const bar = inked(new THREE.Mesh(new THREE.BoxGeometry(BAR_L, BAR_H, BAR_T), [metal, metal, metal, metal, face, metal]));
    pivot.add(bar);
    for (const sx of [-1, 1]) {                                    // 两端的平衡螺母
      const nut = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6), paint(0xc9a347)), 0.002);
      nut.rotation.z = Math.PI / 2;
      nut.position.set(sx * (BAR_L / 2 + 0.008), 0, 0);
      pivot.add(nut);
    }

    // ---- 码架：左边一根立杆，钩码一摞 ----
    const rack = new THREE.Group();
    rack.position.set(RACK_X, 0, 0);
    group.add(rack);
    const rbase = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.01, 24), paint(0x55607a)), 0.002);
    rbase.position.y = 0.005;
    const rpole = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 12), paint(0xaab3bf)), 0.002);
    rpole.position.y = 0.15;
    rack.add(rbase, rpole);
    const rackTop = () => new THREE.Vector3(RACK_X, 0.02 + rackCount() * 0.024 + 0.012, 0);

    // ---- 钩码 ----
    const hookGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.02, 24);
    const weightMat = paint(0x6a7385);
    const makeWeight = (mat = weightMat) => {
      const g = new THREE.Group();
      const body = hull(new THREE.Mesh(hookGeo, mat), 0.002);
      body.position.y = -0.016;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0115, 0.003, 24), paint(0xc9a347));
      rim.position.y = -0.0075;
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.004, 0.0012, 6, 12), paint(0x3b4150));
      loop.position.y = -0.002;
      g.add(body, rim, loop);
      return g;
    };
    const hung = { '-1': [], '1': [] };                    // 挂在杠杆上的（每侧一个池子，用到几个显示几个）
    for (const side of [-1, 1]) for (let i = 0; i < MAX_STACK; i++) { const w = makeWeight(); w.visible = false; group.add(w); hung[side].push(w); }
    const rackStack = [];
    for (let i = 0; i < RACK_N; i++) { const w = makeWeight(); rack.add(w); rackStack.push(w); }
    const rackCount = () => RACK_N - model.stacks['-1'].n - model.stacks['1'].n;
    const held = makeWeight();                              // 拖动时跟着指针走的那个
    held.visible = false;
    group.add(held);

    // ---- 拾取盒（看不见，只管射线） ----
    const rackPick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.06), new THREE.MeshBasicMaterial({ visible: false }));
    rackPick.position.copy(rackTop());
    rackPick.userData.pick = true;
    group.add(rackPick);
    const stackPick = {};
    for (const side of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(GRID * 0.95, 0.13, 0.05), new THREE.MeshBasicMaterial({ visible: false }));
      m.userData.pick = true;
      m.userData.side = side;
      pivot.add(m);
      stackPick[side] = m;
    }

    // ---- 力的箭头、力臂标注、平衡标记 ----
    const arrows = { '-1': arrow(ink.MAGENTA, 0.0028), '1': arrow(ink.MAGENTA, 0.0028) };
    group.add(arrows['-1'], arrows['1']);
    const fTags = { '-1': tag('', 'mag big'), '1': tag('', 'mag big') };
    const lTags = { '-1': tag('', 'mag'), '1': tag('', 'mag') };
    for (const t of Object.values(lTags)) t.el.style.color = '#2a3040';
    const dims = new THREE.Group();
    pivot.add(dims);
    const okTag = tag('✓ 平衡', 'pill big');
    okTag.el.style.color = '#2f8a4c';
    const tip = tag('', 'pill');

    // ---- 挂点位置（group 坐标，跟着杠杆转）；k 带符号：-3 = 左边 3 格 ----
    const holePos = (k) => new THREE.Vector3(k * GRID * Math.cos(model.phi), PIV_Y + k * GRID * Math.sin(model.phi), 0);
    const hangAt = (k) => {                                 // 往 k 这个挂点拖来一个钩码：这一侧的钩码挪到这个挂点，再加一个
      const st = model.stacks[Math.sign(k)];
      st.pos = Math.abs(k);
      st.n = Math.min(MAX_STACK, st.n + 1);
      changed();
    };

    // ---- 状态变化：重建力臂标注、通知面板 ----
    const listeners = {};
    const rebuildDims = () => {
      dims.traverse((o) => o.geometry?.dispose());
      dims.clear();
      for (const side of [-1, 1]) {
        const st = model.stacks[side];
        if (!st.n) continue;
        const x = side * st.pos * GRID, y = BAR_H / 2 + 0.03;
        dims.add(polyline([new THREE.Vector3(0, y, 0.008), new THREE.Vector3(x, y, 0.008)], { color: 0x2a3040, width: 1.3 }));
        dims.add(polyline([new THREE.Vector3(0, y - 0.008, 0.008), new THREE.Vector3(0, y + 0.008, 0.008)], { color: 0x2a3040, width: 1.3 }));
        dims.add(polyline([new THREE.Vector3(x, y - 0.008, 0.008), new THREE.Vector3(x, y + 0.008, 0.008)], { color: 0x2a3040, width: 1.3 }));
      }
    };
    const changed = () => { rebuildDims(); listeners.change?.(); };

    // ---- 拖动：码架 → 挂点（挂一个）；挂着的码 → 码架（取一个） ----
    const holeZones = [];
    for (let k = -HOLES; k <= HOLES; k++) {
      if (!k) continue;
      holeZones.push({ name: `${k > 0 ? '右' : '左'}${Math.abs(k)} 格`, position: () => holePos(k), radius: 0.016, onDrop: () => hangAt(k) });
    }
    const rackZone = { name: '码架', position: () => rackTop(), radius: 0.032, onDrop: () => { const st = model.stacks[lastDragSide]; st.n = Math.max(0, st.n - 1); changed(); } };
    let lastDragSide = 1;
    const pointer = draggable(group, [
      {
        obj: rackPick, plane: 'xy', hint: '拖到杠杆的挂点上：挂一个钩码',
        enabled: () => rackCount() > 0,
        dropzones: holeZones,
        onStart: () => { held.visible = true; },
        onDrag: (p) => { held.position.set(p.x, p.y - 0.012, 0.012); },
        onEnd: () => { held.visible = false; },
      },
      ...[-1, 1].map((side) => ({
        obj: stackPick[side], plane: 'xy', hint: '拖回码架：取下一个钩码',
        enabled: () => model.stacks[side].n > 0,
        dropzones: [rackZone],
        onStart: () => { lastDragSide = side; },
      })),
    ], { tip });

    // ---- 每帧：模型推进 + 摆好所有东西 ----
    const tmp = new THREE.Vector3();
    const pose = () => {
      pivot.rotation.z = model.phi;
      for (const side of [-1, 1]) {
        const st = model.stacks[side];
        const top = holePos(side * st.pos);
        hung[side].forEach((w, i) => {
          w.visible = i < st.n;
          if (i < st.n) w.position.set(top.x, top.y - 0.006 - i * 0.024, BAR_T / 2 + 0.006);
        });
        stackPick[side].position.set(side * st.pos * GRID, -0.05, 0);
        stackPick[side].visible = st.n > 0;
        const F = st.n * F_HOOK;
        const from = new THREE.Vector3(top.x + side * 0.019, top.y - 0.004, BAR_T / 2 + 0.012);
        arrows[side].set(from, new THREE.Vector3(0, -F * 0.06, 0));
        arrows[side].visible = st.n > 0;
        const name = side > 0 ? '1' : '2';
        fTags[side].text(`<i>F</i><sub>${name}</sub>`).show(st.n > 0).at(group.localToWorld(tmp.set(from.x + side * 0.014, from.y - F * 0.06 - 0.004, from.z)));
        lTags[side].text(`<i>l</i><sub>${name}</sub>`).show(st.n > 0).at(pivot.localToWorld(tmp.set(side * st.pos * GRID / 2, BAR_H / 2 + 0.045, 0.008)));
      }
      okTag.show(model.balanced).at(group.localToWorld(tmp.set(0, PIV_Y + 0.1, 0)));
      rackPick.position.copy(rackTop());
      rackStack.forEach((w, i) => { w.visible = i < rackCount(); if (w.visible) w.position.set(0, 0.026 + i * 0.024, 0); });
    };
    rebuildDims();
    pose();

    // ---- 面板 ----
    const S = { rows: [] };
    let recBtn = null, lawEl = null, barsBox = null, tbody = null;
    const locked = () => document.querySelector('#panel .flap')?.classList.contains('locked');
    const reset = () => {
      model.clear();
      model.stacks['-1'].pos = 3; model.stacks['1'].pos = 2;
      S.rows.length = 0;
      if (tbody) tbody.innerHTML = '';
      if (lawEl) lawEl.hidden = true;
      if (barsBox) barsBox.hidden = true;
      changed();
      listeners.status?.('全部重来。从码架拖钩码到杠杆上，先让左边 2 个挂在 3 格处，再在右边配平。');
    };

    const mount = (ui) => {
      const stepper = (side, key, label) => {
        const out = h('output');
        const minus = h('button', { onclick: () => { const st = model.stacks[side]; st[key] = Math.max(key === 'pos' ? 1 : 0, st[key] - 1); changed(); } }, '−');
        const plus = h('button', { onclick: () => { const st = model.stacks[side]; st[key] = Math.min(key === 'pos' ? HOLES : MAX_STACK, st[key] + 1); changed(); } }, '+');
        return { el: h('div', { class: 'seg', style: 'align-items:center' }, h('span', { style: 'flex:0 0 72px;font-size:13px;color:var(--ink2)' }, label), minus, out, plus), out };
      };
      const L = { n: stepper(-1, 'n', '钩码数'), pos: stepper(-1, 'pos', '离支点') };
      const R = { n: stepper(1, 'n', '钩码数'), pos: stepper(1, 'pos', '离支点') };
      for (const s of [L.n, L.pos, R.n, R.pos]) s.out.style.cssText = 'flex:0 0 64px;text-align:center;font:600 15px/1 var(--sans)';
      const balance = { a: h('div', { class: 'fill', style: 'background:#d4006c' }), b: h('div', { class: 'fill', style: 'background:#3d7fd8' }), ao: h('output'), bo: h('output') };
      recBtn = h('button', { class: 'go', onclick: () => record() }, '记录这一组数据');
      lawEl = h('div', { class: 'btn-row', hidden: true, style: 'margin-bottom:12px' });
      const LAW = ['<i>F</i>₁ × <i>l</i>₁ = <i>F</i>₂ × <i>l</i>₂', '<i>F</i>₁ + <i>l</i>₁ = <i>F</i>₂ + <i>l</i>₂', '<i>F</i>₁ ÷ <i>l</i>₁ = <i>F</i>₂ ÷ <i>l</i>₂'];
      barsBox = h('div', { style: 'margin:4px 0 12px', hidden: true },
        h('div', { class: 'ebar', style: 'grid-template-columns:76px 1fr 80px' }, h('span', { html: '<i>F</i>₂ × <i>l</i>₂' }), h('div', { class: 'track' }, balance.b), balance.bo),
        h('div', { class: 'ebar', style: 'grid-template-columns:76px 1fr 80px' }, h('span', { html: '<i>F</i>₁ × <i>l</i>₁' }), h('div', { class: 'track' }, balance.a), balance.ao));
      ui.controls.append(
        note('<b>拖</b>码架上的钩码到杠杆的挂点上挂钩码；拖挂着的钩码回码架取下。也可以用下面的按钮。'),
        h('div', { class: 'ctl' }, h('div', { class: 'ctl-label' }, '左侧：阻力 F₂'), L.n.el, h('div', { style: 'height:6px' }), L.pos.el),
        h('div', { class: 'ctl' }, h('div', { class: 'ctl-label' }, '右侧：动力 F₁'), R.n.el, h('div', { style: 'height:6px' }), R.pos.el),
        barsBox,
        h('div', { class: 'btn-row' }, recBtn, h('button', { class: 'go ghost', onclick: () => reset() }, '全部重来')), lawEl);
      tbody = h('tbody');
      ui.data.append(
        h('table', { class: 'data' },
          h('thead', {}, h('tr', {}, ...['序号', '动力<br><i>F</i><sub>1</sub>/N', '动力臂<br><i>l</i><sub>1</sub>/m', '阻力<br><i>F</i><sub>2</sub>/N', '阻力臂<br><i>l</i><sub>2</sub>/m'].map((t) => h('th', { html: t })))), tbody),
        note('表格和课本第 106 页的一样。'));

      const askLaw = () => {
        lawEl.innerHTML = '';
        [0, 1, 2].sort(() => Math.random() - 0.5).forEach((k) => lawEl.append(h('button', { class: 'go ghost', html: LAW[k], onclick: () => {
          if (k) return ui.status('用表格里的数算一算：每一行，左右两边的哪种算法得数相等？');
          lawEl.hidden = true; barsBox.hidden = false; ui.unlock();
          ui.status('对：杠杆平衡时，<b>动力 × 动力臂 = 阻力 × 阻力臂</b>。下面的两条色条是两边的乘积，再换几种挂法验证。');
        } })));
        lawEl.hidden = false;
        ui.need('还需要：从表格里找出杠杆的平衡条件');
        ui.status('记了 3 组。看看表格：杠杆平衡时，四个量之间有什么关系？');
      };
      const record = () => {
        if (!model.balanced) return ui.status('杠杆还没有在水平位置静止平衡，先调好钩码。');
        const r = model.stacks['1'], l = model.stacks['-1'];
        const row = { F1: r.n * F_HOOK, l1: r.pos * GRID, F2: l.n * F_HOOK, l2: l.pos * GRID };
        if (S.rows.some((x) => x.F1 === row.F1 && x.l1 === row.l1 && x.F2 === row.F2 && x.l2 === row.l2)) return ui.status('这组已经记过了，换一种挂法再试。');
        S.rows.push(row);
        tbody.append(h('tr', { class: 'new' }, h('td', {}, String(S.rows.length)), h('td', {}, row.F1.toFixed(1)), h('td', {}, row.l1.toFixed(2)), h('td', {}, row.F2.toFixed(2)), h('td', {}, row.l2.toFixed(2))));
        if (S.rows.length >= 3 && lawEl.hidden) return askLaw();
        ui.status(`记下了第 ${S.rows.length} 组。${S.rows.length < 3 ? '换一种挂法（改钩码数或位置），再让杠杆平衡。' : ''}`);
        if (S.rows.length < 3) ui.need(`还需要再平衡并记录 ${3 - S.rows.length} 组`);
      };

      let wasBalanced = false;
      listeners.change = () => {
        const l = model.stacks[-1], r = model.stacks[1];
        L.n.out.textContent = `${l.n} 个`; L.pos.out.textContent = `${l.pos} 格`;
        R.n.out.textContent = `${r.n} 个`; R.pos.out.textContent = `${r.pos} 格`;
        const a = r.n * F_HOOK * r.pos * GRID, b = l.n * F_HOOK * l.pos * GRID, max = 0.3;
        balance.a.style.width = `${(a / max) * 100}%`; balance.b.style.width = `${(b / max) * 100}%`;
        balance.ao.textContent = `${a.toFixed(2)} N·m`; balance.bo.textContent = `${b.toFixed(2)} N·m`;
        wasBalanced = false;
      };
      listeners.status = (m) => ui.status(m);
      listeners.balanced = (now) => {
        if (now && !wasBalanced) ui.status('✓ 杠杆在水平位置平衡了！可以记录数据。');
        recBtn.disabled = !now;
        wasBalanced = now;
      };
      listeners.change();
      ui.need('让杠杆水平平衡并记录 3 组数据（每次换一种挂法）');
      ui.status('从码架拖钩码：先在左边 3 格处挂 2 个，再在右边配平。');
    };

    // ---- 质检流程：走真的拖放路径（和学生用鼠标一样） ----
    const qa = qaFlow(pointer, [
      { name: '左边 3 格挂第 1 个', drag: rackPick, to: () => holePos(-3) },
      { name: '左边 3 格挂第 2 个', drag: rackPick, to: () => holePos(-3) },
      { name: '右边 2 格挂第 1 个', drag: rackPick, to: () => holePos(2) },
      { name: '右边 2 格挂第 2 个', drag: rackPick, to: () => holePos(2) },
      { name: '右边 2 格挂第 3 个', drag: rackPick, to: () => holePos(2) },
      { name: '等它平衡', run() {}, wait: 3 },
      { name: '记录第 1 组', run() { recBtn.click(); if (S.rows.length !== 1) throw Error('第 1 组没记上'); } },
      { name: '换成左 2 码 4 格、右 4 码 2 格', run() { model.hang(-1, 4, 2); model.hang(1, 2, 4); changed(); } },
      { name: '等它平衡', run() {}, wait: 3 },
      { name: '记录第 2 组', run() { recBtn.click(); if (S.rows.length !== 2) throw Error('第 2 组没记上'); } },
      { name: '换成左 1 码 5 格、右 5 码 1 格', run() { model.hang(-1, 5, 1); model.hang(1, 1, 5); changed(); } },
      { name: '等它平衡', run() {}, wait: 3 },
      { name: '记录第 3 组并选出平衡条件', run() {
        recBtn.click();
        if (S.rows.length !== 3) throw Error('第 3 组没记上');
        const right = [...lawEl.querySelectorAll('button')].find((b) => b.innerHTML.includes('×'));
        right.click();
        if (locked()) throw Error('选对后结论没有解锁');
      } },
    ]);

    return {
      group,
      size: { w: 0.8, d: 0.16, h: 0.55 },
      view: { elev: 9, azim: 0, lookY: 0.52, margin: 1.2 },
      pointer,
      mount,
      update(dt) {
        model.advance(dt);
        pointer.update(dt);
        pose();
        listeners.balanced?.(model.balanced);
      },
      dispose() { pointer.dispose(); },
      debug: { qa, S: model, get state() { return { phi: model.phi, rows: S.rows, rack: rackCount(), balanced: model.balanced }; } },
    };
  },
};
