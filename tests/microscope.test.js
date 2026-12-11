import test from 'node:test';
import assert from 'node:assert/strict';
import { Microscope, EYEPIECE, OBJECTIVES, COARSE_STEP, FINE_RANGE, FOCAL } from '../src/lessons/kit/microscopeSim.js';
const close = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) < t, `${a} != ${b}`);

test('放大倍数 = 目镜 × 物镜（不是相加）', () => {
  const m = new Microscope();
  for (let i = 0; i < 3; i++) {
    m.setObjective(i);
    close(m.magnification, EYEPIECE * OBJECTIVES[i]);
  }
  m.setObjective(1);
  close(m.magnification, 100);          // 预测题：10× 目镜 + 10× 物镜 = 100×
});

test('视野范围随倍数变小：直径 ∝ 1/物镜，可见细胞数跟着少', () => {
  const m = new Microscope();
  m.setObjective(0);                    // 4×：视野 4.5 mm
  close(m.fov, 4.5);
  const n4 = m.visibleCells;
  m.setObjective(2);                    // 40×：视野 0.45 mm
  close(m.fov, 0.45);
  assert.ok(m.visibleCells < n4 / 8);   // 40× 看到的细胞少一个数量级（物像更大、视野更小）
});

test('焦深：低倍宽容大、高倍窄（差一点就糊）', () => {
  const m = new Microscope();
  m.placeSlide(true);
  m.setObjective(0); m.tube = 8.0 + 1.2; m.fine = 0;      // 4× 正焦
  close(m.sharpness(), 1);
  m.moveCoarse(1.5);                                       // 低倍偏 1.5 mm 还有七成清晰
  assert.ok(m.sharpness() > 0.3 && m.sharpness() < 1);
  m.setObjective(2); m.tube = 7.0 + 1.2;                  // 40× 正焦
  close(m.sharpness(), 1);
  m.moveCoarse(0.3);                                       // 高倍偏 0.3 mm 就全糊了
  assert.equal(m.sharpness(), 0);
});

test('齐焦 + 细准焦：低倍看清后换 40×，失焦量在细准焦量程内；粗准焦一格会跳过焦深', () => {
  const m = new Microscope();
  m.placeSlide(true);
  m.setObjective(0); m.tube = 8.0 + 1.2;                  // 4× 调清
  close(m.sharpness(), 1);
  m.setObjective(2);                                       // 直接换 40×
  assert.equal(m.sharpness(), 0);                          // 糊了
  const err = m.focusError;
  assert.ok(err <= FINE_RANGE, `换镜后失焦 ${err}mm，细准焦够不着`);   // 细准焦够得着
  m.moveFine(FOCAL[2] - (m.gap + m.fine));                 // 只用细准焦调回清晰（课本步骤❻）
  assert.ok(m.sharpness() >= 0.85);
  m.fine = 0; m.tube = 7.0 + 1.2;
  m.moveCoarse(COARSE_STEP);                               // 粗准焦走一格 = 0.8mm > 2×焦深
  assert.equal(m.sharpness(), 0);                          // 一格就跳出焦面
});

test('倒像：玻片往右移，像往左移（旋转 180°）', () => {
  const m = new Microscope();
  const d = m.imageShift(0.6, -0.2);
  close(d.x, -0.6); close(d.y, 0.2);
});

test('对光：反光镜角度、光圈都要调，亮度过线才算“明亮的圆形视野”；高倍更暗', () => {
  const m = new Microscope();
  assert.ok(!m.lightOk);                  // 初始：角度偏、光圈小
  m.setObjective(0); m.mirror = 0.72; m.iris = 0.9;
  assert.ok(m.lightOk);
  const b4 = m.brightness();
  m.setObjective(2);
  assert.ok(m.brightness() < b4 * 0.6);   // 40× 视野明显更暗
});

test('镜头压玻片：降到底被顶住、crashed 留痕；升回去才能继续', () => {
  const m = new Microscope();
  m.placeSlide(true);
  m.moveCoarse(-30);
  close(m.tube, 1.0 + 1.2);               // 顶在临界高度，没穿模
  assert.ok(m.crashed);
  m.moveCoarse(2);                        // 升上去（警示仍在，直到重新放片/重来）
  assert.ok(m.tube > 2);
});

test('看清物像要连续 0.3 s：扫过焦面不算，停在焦面上才算', () => {
  const m = new Microscope();
  m.placeSlide(true); m.setObjective(0); m.mirror = 0.72; m.iris = 0.9;
  m.tube = 8.0 + 1.2;
  m.advance(0.1);
  assert.ok(!m.lowSeen);
  m.advance(0.25);
  assert.ok(m.lowSeen && !m.highSeen);
  m.setObjective(2); m.moveFine(FOCAL[2] - (m.gap + m.fine));   // 40× 也只用细准焦调清
  // 注意 moveFine 的方向：向误差归零走
  m.advance(0.4);
  assert.ok(m.highSeen);
});
