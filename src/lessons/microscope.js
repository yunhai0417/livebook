// 图1-11 光学显微镜（人教版生物七上 P12–16）：练习使用显微镜——转转换器对光、放玻片、侧视降镜筒、
// 目镜观察调焦、换高倍只用细准焦；在右侧视野窗里自己看到"放大倍数 = 目镜×物镜，倍数越大物像越大、视野越小"。
// 模型在 kit/microscopeSim.js，测试在 tests/microscope.test.js。
import { h } from '../ui/Panel.js';
import { seg, slider, buttons, note } from './kit/ui.js';
import { draggable } from './kit/interact.js';
import { qaFlow } from './kit/chemlesson.js';
import { Microscope, OBJECTIVES, FOCAL, SLIDE_T } from './kit/microscopeSim.js';

const MM = 0.001;                 // 模型是毫米，场景是米
const STAGE_Y = 0.052;            // 载物台面高度
const TUBE_MIN = 2.4, TUBE_MAX = 20;
const DESK = { x: -0.135, z: 0.05 };          // 玻片待放的桌角

export default {
  id: 'microscope',
  fig: '图1-11',
  title: '练习使用显微镜',
  stampText: '实验',
  predict: {
    q: '这台显微镜的目镜上标着"10×"，物镜上标着"10×"。<br>用它观察，物像被放大多少倍？',
    hint: '两个数怎么合起来？',
    options: ['20 倍', '100 倍', '1000 倍'],
    answer: 1,
  },
  need: '照课本六步做完一次观察：低倍（4×）看清物像，再换 40× 看清一次，然后回答高倍视野的问题',
  conclusion: {
    quote: '一台显微镜的目镜与物镜放大倍数的乘积就是该显微镜的放大倍数。显微镜的放大倍数越大，观察到的物像就越大，但观察的视野范围就越小。',
    formula: '放大倍数 = 目镜放大倍数 × 物镜放大倍数',
    why: '例如 10× 目镜配 4× 物镜，放大 40 倍，视野里能看到一小片细胞；换成 40× 物镜放大 400 倍，每个细胞大得多了，但视野范围变小，一次只能看到一两个——你在视野窗里自己看到的就是这句话。',
    src: '课本第 16 页 · 第二章 第1节 学习使用显微镜',
  },

  create({ THREE, ink, tag }) {
    const { paint, hull, inked } = ink;
    const group = new THREE.Group();
    const model = new Microscope();

    // ---- 底座和镜臂 ----
    const base = hull(new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.012, 0.09), paint(0x525c6e)), 0.002);
    base.position.set(0, 0.006, -0.012);
    const arm = hull(new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.15, 0.024), paint(0x8b95a5)), 0.002);
    arm.position.set(0, 0.086, -0.036);
    group.add(base, arm);

    // ---- 载物台 + 通光孔 + 压片夹 + 遮光器 ----
    const stage = hull(new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.005, 0.066), paint(0x525c6e)), 0.002);
    stage.position.y = STAGE_Y;
    group.add(stage);
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.007, 20), paint(0x14161c));
    hole.position.y = STAGE_Y;
    group.add(hole);
    for (const sz of [-1, 1]) {                                   // 压片夹
      const clip = hull(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.0015, 0.006), paint(0xb9c2cc)), 0.0008);
      clip.position.set(0.026, STAGE_Y + 0.0035, sz * 0.016);
      group.add(clip);
    }
    const irisDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.002, 24), paint(0x3a4250));
    irisDisc.position.y = STAGE_Y - 0.006;
    group.add(irisDisc);

    // ---- 反光镜 ----
    const mirrorG = new THREE.Group();
    mirrorG.position.set(0, STAGE_Y - 0.018, 0.004);
    group.add(mirrorG);
    const mirror = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.0022, 28), [paint(0x8b95a5), paint(0xd8e2e8), paint(0x8b95a5)]);
    mirror.rotation.z = Math.PI / 2;
    mirrorG.add(mirror);
    const mirrorStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.012, 10), paint(0x3a4250));
    mirrorStem.position.y = -0.008;
    mirrorG.add(mirrorStem);

    // ---- 镜筒组：物镜前端在组内 y=0，整组随粗准焦螺旋升降 ----
    const lift = new THREE.Group();
    group.add(lift);
    const tube = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.056, 24), paint(0x8b95a5)), 0.002);
    tube.position.y = 0.055;
    const eyepiece = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0115, 0.026, 24), paint(0x3a4250)), 0.0018);
    eyepiece.position.y = 0.096;
    lift.add(tube, eyepiece);
    const nose = new THREE.Group();                               // 转换器：绕自身轴转，把某个物镜换到光轴上
    nose.position.y = 0.024;
    lift.add(nose);
    const plate = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.005, 24), paint(0x525c6e)), 0.0018);
    nose.add(plate);
    const objLens = [];
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + Math.PI / 2;             // 三个物镜在圆盘边上隔 120°；i=0 时那颗转到光轴（圆心正上）
      const r = 0.014;
      const o = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.0045 - i * 0.0006, 0.0055 - i * 0.0005, 0.021 - i * 0.002, 16), paint(0xc9a347)), 0.0012);
      o.position.set(Math.cos(a) * r, -0.012, Math.sin(a) * r);
      nose.add(o);
      objLens.push(o);
    }

    // ---- 粗、细准焦螺旋（在镜臂两侧，转螺旋升降镜筒；拾取区在右手边露出的轴头上，别被玻片挡射线） ----
    const coarseKnob = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.056, 20), paint(0x525c6e)), 0.0018);
    coarseKnob.rotation.z = Math.PI / 2;
    coarseKnob.position.set(0, 0.038, -0.024);
    const fineKnob = hull(new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.05, 18), paint(0x8b95a5)), 0.0014);
    fineKnob.rotation.z = Math.PI / 2;
    fineKnob.position.set(0, 0.021, -0.024);
    group.add(coarseKnob, fineKnob);

    // ---- 玻片标本（洋葱表皮装片）：玻璃 + 中间一方紫色标本 + 标签 ----
    const slideG = new THREE.Group();
    group.add(slideG);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.0012, 0.072),
      new THREE.MeshToonMaterial({ color: 0xcfe0e4, transparent: true, opacity: 0.55 }));
    const specimen = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.0004, 0.008), paint(0x9b7fae));
    specimen.position.y = 0.0008;
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.0006, 0.012), paint(0xf2ead6));
    tab.position.set(0, -0.0002, -0.042);
    slideG.add(glass, specimen, tab);
    const slidePick = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.004, 0.082), new THREE.MeshBasicMaterial({ visible: false }));
    slidePick.userData.pick = true;
    slidePick.position.z = -0.004;
    slideG.add(slidePick);

    // ---- 视野窗：一台"凑近目镜看的眼睛"，圆形画中画 ----
    const viewCanvas = document.createElement('canvas');
    viewCanvas.width = viewCanvas.height = 256;
    const vg = viewCanvas.getContext('2d');
    const blurC = document.createElement('canvas');
    const viewTex = new THREE.CanvasTexture(viewCanvas);
    viewTex.colorSpace = THREE.SRGBColorSpace;
    const viewDisc = new THREE.Mesh(new THREE.CircleGeometry(0.082, 48), new THREE.MeshBasicMaterial({ map: viewTex }));
    viewDisc.position.set(0.152, 0.118, 0.012);
    viewDisc.rotation.y = -0.38;
    group.add(viewDisc);
    const viewRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.0035, 10, 48), paint(0x3a4250));
    viewRing.position.copy(viewDisc.position);
    viewRing.rotation.copy(viewDisc.rotation);
    group.add(viewRing);
    const viewTag = tag('目镜里看到的', 'pill');
    const objTag = tag('', 'pill big');
    const crashTag = tag('⚠ 镜头压到玻片了！快转粗准焦螺旋升上去', 'pill big');
    crashTag.el.style.color = '#c02040';
    const tip = tag('', 'pill');

    // ---- 标本图案：1200px = 6mm 见方的洋葱表皮细胞（200px/mm），一次画好 ----
    const SPEC = 1200, PPM = 200;
    const spec = document.createElement('canvas');
    spec.width = spec.height = SPEC;
    (() => {
      const g = spec.getContext('2d');
      g.fillStyle = '#e7eef0';
      g.fillRect(0, 0, SPEC, SPEC);
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const CW = 0.09 * PPM, CH = 0.064 * PPM;                   // 一个细胞约 0.09 × 0.064 mm
      for (let row = 0, y = 40; y < SPEC - 60; row++, y += CH) {
        const off = (row % 2) * CW * 0.45;
        for (let x = 40 - CW + off; x < SPEC - 60; x += CW) {
          const w = CW * (0.92 + rnd() * 0.1), hgt = CH * (0.9 + rnd() * 0.14);
          const px = x + (rnd() - 0.5) * 2, py = y + (rnd() - 0.5) * 2;
          g.fillStyle = rnd() > 0.5 ? '#f6f0e4' : '#f1e9dd';
          g.fillRect(px, py, w, hgt);
          g.strokeStyle = '#8d76a0';
          g.lineWidth = 1.6;
          g.strokeRect(px, py, w, hgt);
          g.beginPath();                                          // 细胞核：碘液染成的深色小点
          g.arc(px + w * (0.3 + rnd() * 0.4), py + hgt * (0.3 + rnd() * 0.4), 2.4 + rnd() * 1.4, 0, Math.PI * 2);
          g.fillStyle = '#6b5378';
          g.fill();
        }
      }
    })();

    // ---- 视野窗每帧重画：亮度、放大、清晰度、倒像都在这里 ----
    const drawView = () => {
      const b = model.brightness();
      const v = Math.round(4 + b * 236);
      vg.fillStyle = `rgb(${v},${v},${Math.round(v * 0.985)})`;
      vg.fillRect(0, 0, 256, 256);
      if (b > 0.07 && model.slide.placed) {
        const src = Math.max(6, model.fov * PPM);                // 这一级放大看多宽的一块（px）
        const clampc = (c) => Math.min(SPEC - src / 2, Math.max(src / 2, c));
        const cx = clampc(-model.slide.x * PPM), cy = clampc(-model.slide.y * PPM);   // 倒像：看的是玻片反方向的那块
        const s1 = Math.max(10, Math.round(256 * (0.16 + 0.84 * model.sharpness()))); // 失焦 = 先缩小再放大（糊）
        blurC.width = blurC.height = s1;
        const g1 = blurC.getContext('2d');
        g1.save();
        g1.translate(s1 / 2, s1 / 2);
        g1.rotate(Math.PI);                                       // 倒像：整个画面转 180°
        g1.drawImage(spec, cx - src / 2, cy - src / 2, src, src, -s1 / 2, -s1 / 2, s1, s1);
        g1.restore();
        vg.drawImage(blurC, 0, 0, 256, 256);
        vg.fillStyle = `rgba(8,8,12,${(1 - b) * 0.82})`;          // 光不够：画面整体压暗
        vg.fillRect(0, 0, 256, 256);
      }
      vg.globalCompositeOperation = 'destination-in';             // 圆形视野
      vg.beginPath();
      vg.arc(128, 128, 123, 0, Math.PI * 2);
      vg.fillStyle = '#fff';
      vg.fill();
      vg.globalCompositeOperation = 'source-over';
      vg.lineWidth = 7;
      vg.strokeStyle = 'rgba(22,24,32,0.92)';
      vg.beginPath();
      vg.arc(128, 128, 121, 0, Math.PI * 2);
      vg.stroke();
      viewTex.needsUpdate = true;
    };

    // ---- 拾取盒：看不见，只管射线。位置错开，谁也不挡谁 ----
    const pickBox = (parent, x, y, z, w, hgt, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), new THREE.MeshBasicMaterial({ visible: false }));
      m.userData.pick = true;
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };
    const nosePick = pickBox(lift, 0, 0.024, 0.004, 0.05, 0.03, 0.05);                        // 跟着镜筒升降
    const mirrorPick = pickBox(group, 0, STAGE_Y - 0.018, 0.006, 0.026, 0.014, 0.012);        // 只包反光镜本体
    const coarsePick = pickBox(group, -0.026, 0.038, -0.024, 0.014, 0.016, 0.014);            // 左手边的轴头（镜头这一侧），射线不被玻片挡
    const finePick = pickBox(group, -0.026, 0.021, -0.024, 0.012, 0.011, 0.012);

    // ---- 状态推进（面板和拖拽走同一套） ----
    const setObj = (i) => { model.setObjective(((i % 3) + 3) % 3); syncPanel(); };
    const coarseTo = (t) => model.moveCoarse(t - model.tube);
    let slideHeld = false, lastPt = null;
    const placeSlideAt = (x, z, quiet) => {
      model.slide.placed = true;
      model.slide.x = Math.min(8, Math.max(-8, x * 1000));
      model.slide.y = Math.min(5, Math.max(-5, z * 1000));
      if (!quiet) listeners.say?.('压片夹压住了。拖动玻片，把标本（紫色那块）移到通光孔中心。');
    };

    const pointer = draggable(group, [
      {
        obj: slidePick, plane: 'xz', offset: STAGE_Y + 0.004, hint: '拖到载物台上：正面朝上放好',
        onStart: () => { slideHeld = true; },
        onDrag: (p) => {
          if (model.slide.placed) placeSlideAt(p.x, p.z, true);
          else slideG.position.set(p.x, STAGE_Y + 0.004, p.z);
        },
        onEnd: () => {
          slideHeld = false;
          if (!model.slide.placed) {
            if (Math.abs(slideG.position.x) < 0.022 && Math.abs(slideG.position.z) < 0.017) placeSlideAt(slideG.position.x, slideG.position.z);
          }
        },
      },
      {
        obj: nosePick, plane: 'xy', offset: 0.03, hint: '拖着转：把物镜换到光轴上',
        onStart: () => { lastPt = null; },
        onDrag: (p) => { if (lastPt) nose.rotation.y += (p.x - lastPt.x) * 9; lastPt = p; },
        onEnd: () => { setObj(Math.round(-nose.rotation.y / (Math.PI * 2 / 3))); },
      },
      {
        obj: mirrorPick, plane: 'xy', offset: 0.012, hint: '拖着转反光镜：让视野亮起来',
        onDrag: (p) => { model.mirror = Math.min(1, Math.max(0, (p.y - 0.028) / 0.018)); syncPanel(); },
      },
      {
        obj: coarsePick, plane: 'xy', offset: -0.012, hint: '粗准焦螺旋：拖着升降镜筒（一格走得远）',
        onStart: () => { lastPt = null; },
        onDrag: (p) => { if (lastPt) model.moveCoarse((p.y - lastPt.y) * 280); lastPt = p; syncPanel(); },
      },
      {
        obj: finePick, plane: 'xy', offset: -0.012, hint: '细准焦螺旋：只微调一点点',
        onStart: () => { lastPt = null; },
        onDrag: (p) => { if (lastPt) model.moveFine((p.y - lastPt.y) * 26); lastPt = p; syncPanel(); },
      },
    ], { tip });

    // ---- 阶段提示：照课本六步（低倍看清之前按六步走；看清后进入高倍段，不再回头管前几步） ----
    const stageInfo = () => {
      if (model.crashed && model.slide.placed && model.gap <= SLIDE_T + 0.001 + 1.4) return { n: 0, s: '⚠ 物镜碰到了玻片！先转粗准焦螺旋把镜筒升上去，再重新慢慢降。' };
      if (!model.lowSeen) {
        if (model.objIdx !== 0) return { n: 1, s: '① 转动转换器，让低倍物镜 4× 对准通光孔（物镜下端离载物台 2 厘米左右）。' };
        if (!model.lightOk) return { n: 2, s: '② 对光：把光圈调大，慢慢转反光镜，直到视野窗里是一片明亮的圆形视野。' };
        if (!model.slide.placed) return { n: 3, s: '③ 把玻片标本正面朝上拖到载物台上，用压片夹压住。' };
        if (Math.hypot(model.slide.x, model.slide.y) > 1.5) return { n: 4, s: '④ 拖动玻片，把标本（紫色那块）移到通光孔中心。' };
        if (model.tube > FOCAL[0] + SLIDE_T + 1.2) return { n: 5, s: '⑤ 从侧面看着物镜，转动粗准焦螺旋，让镜筒慢慢降到接近玻片——别碰到它！' };
        return { n: 6, s: '⑥ 一只眼看视野窗，反方向转粗准焦螺旋让镜筒慢慢上升，直到看清物像；再略转细准焦螺旋调到最清晰。' };
      }
      if (!model.highSeen) return { n: 7, s: '把要观察的细胞移到视野中央，转动转换器换 40×，只用细准焦螺旋调焦（切忌用粗准焦螺旋！）。' };
      return { n: 8, s: '低倍、高倍都看清了。回答下面的观察问题。' };
    };

    // ---- 面板 ----
    let objSeg = null, mirrorS = null, irisS = null, coarseS = null, fineS = null, magOut = null, askEl = null, fovOut = null;
    let askHigh = null, askedHigh = false;          // askHigh 在 mount 里接管（要用 ui），update 到第 8 步时调用
    const locked = () => document.querySelector('#panel .flap')?.classList.contains('locked');
    const listeners = {};
    const syncPanel = () => {
      if (!objSeg) return;
      objSeg.set(model.objIdx);
      const act = document.activeElement;
      if (act !== mirrorS.input) mirrorS.set(Math.round(model.mirror * 100));
      if (act !== irisS.input) irisS.set(Math.round(model.iris * 100));
      if (act !== coarseS.input) coarseS.set(Math.min(TUBE_MAX, Math.max(TUBE_MIN, model.tube)).toFixed(1));
      if (act !== fineS.input) fineS.set(model.fine.toFixed(2));
      magOut.textContent = `10 × ${model.obj} = ${model.magnification} 倍`;
      fovOut.textContent = `视野直径约 ${model.fov < 1 ? model.fov.toFixed(2) : model.fov.toFixed(1)} mm`;  // 40× 视野 0.45 mm，一位小数会进成 0.5
    };
    const reset = () => {
      model.reset();
      nose.rotation.y = -(Math.PI * 2) / 3;
      askEl.hidden = true;
      askedHigh = false;
      listeners.say?.('全部重来。照着课本来：先对光，再放片，侧视降镜筒，目镜观察升镜筒。');
    };

    const mount = (ui) => {
      objSeg = seg('物镜（转换器）', ['4× 低倍', '10×', '40× 高倍'], (v, i) => setObj(i), { value: model.objIdx });
      magOut = h('output');
      fovOut = h('output');
      mirrorS = slider('反光镜角度', { min: 0, max: 100, step: 1, value: model.mirror * 100, fmt: (v) => `${v}`, onInput: (v) => { model.mirror = v / 100; } });
      irisS = slider('光圈大小', { min: 20, max: 100, step: 1, value: model.iris * 100, onInput: (v) => { model.iris = v / 100; } });
      coarseS = slider('粗准焦螺旋（镜筒高度）', { min: TUBE_MIN, max: TUBE_MAX, step: 0.1, value: model.tube, fmt: (v) => `${v.toFixed(1)} mm`, onInput: (v) => coarseTo(v) });
      fineS = slider('细准焦螺旋', { min: -1.6, max: 1.6, step: 0.05, value: 0, fmt: (v) => v.toFixed(2), onInput: (v) => model.moveFine(v - model.fine) });
      askEl = h('div', { class: 'btn-row', hidden: true });
      const ASK = ['物像更大，视野范围更小', '物像更小，视野范围更大', '物像和视野都没有变'];
      askHigh = () => {
        askEl.innerHTML = '';
        [0, 1, 2].sort(() => Math.random() - 0.5).forEach((k) => askEl.append(h('button', { class: 'go ghost', onclick: () => {
          if (k !== 0) return ui.status('再回视野窗比一比：40× 和刚才 4× 下，细胞的大小、一次能看到的个数。');
          askEl.hidden = true;
          ui.unlock();
          ui.status('对！这就是课本第 16 页的那句话：放大倍数越大，物像越大，视野范围越小。掀开结论看看。');
        } }, ASK[k])));
        askEl.hidden = false;
        ui.status('换到 40× 前后你都在视野窗里看到了——和低倍比，它什么样？');
      };
      ui.controls.append(
        note('<b>六步</b>照课本来：转换器对光 → 放玻片 → 侧视降镜筒 → 目镜观察升镜筒 → 细准焦 → 高倍只用细准焦。都能直接拖，也能用下面的控件。'),
        objSeg.el,
        h('div', { class: 'ctl' }, h('div', { class: 'ctl-label' }, '放大倍数（目镜 × 物镜）'), magOut),
        h('div', { class: 'ctl' }, h('div', { class: 'ctl-label' }, '现在这一级'), fovOut),
        mirrorS.el, irisS.el, coarseS.el, fineS.el,
        buttons([{ text: '全部重来', ghost: true, onClick: () => reset() }]).el,
        askEl);
      ui.data.append(
        note('视野窗是凑近目镜看到的样子。<b>对光</b>时它是明亮的圆形；<b>看清后换高倍</b>，自己数一数：视野里的细胞变多了还是变少了？每个细胞变大了还是变小了？'),
        note('玻片往哪边拖，视野里的像往<b>反方向</b>跑——显微镜里看到的是倒着的像。'));
      listeners.say = (m) => ui.status(m);
      listeners.update = () => { syncPanel(); };
      syncPanel();
      ui.need('照课本六步练习：低倍（4×）看清物像，再换 40× 看清一次');
      ui.status(stageInfo().s);
    };

    // ---- 质检流程：面板/拖拽走同一套状态 ----
    const qa = qaFlow(pointer, [
      { name: '转换器转到低倍 4×', run() { setObj(0); } },
      { name: '对光：光圈调大、反光镜转正', run() { model.mirror = 0.72; model.iris = 0.95; syncPanel(); } },
      { name: '把玻片拖到载物台中心', drag: slidePick, to: () => new THREE.Vector3(0, STAGE_Y + 0.004, 0) },
      { name: '侧视降镜筒到接近玻片', run() { coarseTo(FOCAL[0] + SLIDE_T + 0.8); syncPanel(); } },
      { name: '目镜观察，升镜筒直到看清（低倍）', run() { coarseTo(FOCAL[0] + SLIDE_T + 0.2); syncPanel(); }, wait: 1.6 },
      { name: '低倍看清了', run() { if (!model.lowSeen) throw Error('低倍没有看清'); } },
      { name: '转动转换器换 40×', run() { setObj(2); } },
      { name: '只用细准焦螺旋调清（高倍）', run() { model.moveFine(FOCAL[2] - (model.gap + model.fine)); syncPanel(); }, wait: 1.6 },
      { name: '高倍看清了', run() { if (!model.highSeen) throw Error('高倍没有看清'); } },
      { name: '回答：换高倍后视野的变化', run() {
        if (askEl.hidden) throw Error('归纳题没有出现');
        const right = [...askEl.querySelectorAll('button')].find((b) => b.textContent === '物像更大，视野范围更小');
        right.click();
        if (locked()) throw Error('答对后结论没有解锁');
      } },
    ]);

    // ---- 每帧 ----
    let lastStage = -1;
    const pose = () => {
      lift.position.y = STAGE_Y + model.tube * MM;
      const target = -model.objIdx * ((Math.PI * 2) / 3);
      let d = target - nose.rotation.y;
      d = ((d + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      nose.rotation.y += d * 0.25;                                // 转换器转过去有个过程
      mirrorG.rotation.x = 0.22 + model.mirror * 0.95;
      irisDisc.rotation.y = (1 - model.iris) * 1.4;
      coarseKnob.rotation.x = model.tube * 1.8;
      fineKnob.rotation.x = model.fine * 9;
      if (model.slide.placed) slideG.position.set(model.slide.x * MM, STAGE_Y + 0.0018, model.slide.y * MM);
      else if (!slideHeld) slideG.position.set(DESK.x, 0.002, DESK.z);
      slideG.rotation.y = model.slide.placed ? 0 : 0.4;
      objTag.text(`${model.obj}×`).at(group.localToWorld(new THREE.Vector3(0, STAGE_Y + model.tube * MM + 0.036, 0.02)));
      viewTag.at(group.localToWorld(new THREE.Vector3(0.152, 0.212, 0.012)));
      crashTag.show(model.slide.placed && model.gap <= SLIDE_T + 0.001 + 1.3).at(group.localToWorld(new THREE.Vector3(0, STAGE_Y + model.tube * MM + 0.006, 0.03)));
    };

    return {
      group,
      size: { w: 0.46, d: 0.16, h: 0.26 },
      view: { elev: 13, azim: -22, lookY: 0.11, margin: 1.18 },
      pointer,
      mount,
      update(dt) {
        model.advance(dt);
        pointer.update(dt);
        pose();
        drawView();
        listeners.update?.();
        const st = stageInfo();
        if (st.n !== lastStage) {
          lastStage = st.n;
          listeners.say?.(st.s);
          if (st.n === 8 && askHigh && !askedHigh) { askedHigh = true; askHigh(); }
        }
      },
      dispose() { pointer.dispose(); },
      debug: { qa, S: model, get state() { return { obj: model.obj, mag: model.magnification, tube: +model.tube.toFixed(2), fine: +model.fine.toFixed(2), light: model.lightOk, low: model.lowSeen, high: model.highSeen, placed: model.slide.placed, crashed: model.crashed, sharp: +model.sharpness().toFixed(2), bright: +model.brightness().toFixed(2), stage: stageInfo().n }; } },
    };
  },
};
