import test from 'node:test';
import assert from 'node:assert/strict';
import { LeverBalance } from '../src/lessons/kit/leverBalance.js';
const close = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) < t, `${a} != ${b}`);

test('钩码力矩：F₁l₁ = F₂l₂ 时为零；左重为正、右重为负', () => {
  const m = new LeverBalance();
  m.hang(-1, 3, 2); m.hang(1, 2, 3);          // 1.0 N × 0.06 m 与 1.5 N × 0.04 m
  close(m.torque(), 0, 1e-12);
  m.hang(1, 2, 2);                             // 右边轻了：左沉
  assert.ok(m.torque() > 0);
  m.hang(-1, 2, 1); m.hang(1, 5, 1);           // 左 0.5 × 0.04，右 0.5 × 0.10：右沉
  assert.ok(m.torque() < 0);
  close(m.torque(), -(0.5 * 0.1 - 0.5 * 0.04), 1e-12);
  m.clear();
  close(m.torque(), 0);
});

test('转动惯量 = 细杆 + 每个钩码 m·x²（m = F/g）', () => {
  const m = new LeverBalance();
  const Ibar = (0.12 * 0.52 ** 2) / 12, mh = 0.5 / 9.8;
  close(m.inertia(), Ibar, 1e-12);
  m.hang(-1, 5, 4); m.hang(1, 2, 1);
  close(m.inertia(), Ibar + 4 * mh * 0.1 ** 2 + mh * 0.04 ** 2, 1e-12);
});

test('平衡的挂法：从歪着开始也回到水平停住，balanced 为真；换掉一个码就不再平衡', () => {
  const m = new LeverBalance();
  m.hang(-1, 3, 2); m.hang(1, 2, 3);
  m.phi = 0.2;
  for (let i = 0; i < 400; i++) m.advance(0.017);
  close(m.phi, 0, 2e-3);
  assert.ok(Math.abs(m.omega) < 0.03);
  assert.ok(m.balanced);
  m.hang(1, 2, 2);                             // 右边少一个码
  for (let i = 0; i < 600; i++) m.advance(0.017);
  assert.ok(!m.balanced);
});

test('只挂一侧：向重的一侧转，被限幅搁住不发散', () => {
  const m = new LeverBalance();
  m.hang(-1, 5, 4);
  for (let i = 0; i < 600; i++) m.advance(0.017);
  close(m.phi, 0.3, 1e-9);
  m.clear();
  m.hang(1, 5, 4); m.hang(-1, 1, 1);           // 右边重得多
  for (let i = 0; i < 600; i++) m.advance(0.017);
  close(m.phi, -0.3, 1e-9);
});

test('不挂码时重心低于支点：给了初速也耗散回水平，能量只减不增', () => {
  const m = new LeverBalance();
  m.omega = 2;
  const k = 0.12 * 9.8 * 0.01;                 // 回正刚度 M·g·d
  const E = () => 0.5 * m.inertia() * m.omega ** 2 + k * (1 - Math.cos(m.phi));
  let e = E();
  for (let i = 0; i < 600; i++) {
    m.advance(0.017);
    const now = E();
    assert.ok(now <= e + 1e-15, `能量增加了：${e} → ${now}`);
    e = now;
  }
  assert.ok(Math.abs(m.phi) < 0.012 && Math.abs(m.omega) < 0.03);
});

test('无阻尼时绕水平位置做摆动：能量守恒，周期 = 2π√(I/Mgd)', () => {
  const m = new LeverBalance({ damping: 0, substeps: 24 });
  m.hang(-1, 3, 2); m.hang(1, 2, 3);           // 力矩为零，只受重心回正
  m.phi = 0.03;
  const I = m.inertia(), k = 0.12 * 9.8 * 0.01;
  const E = () => 0.5 * I * m.omega ** 2 + k * (1 - Math.cos(m.phi));
  const e0 = E();
  let prev = 0, tPrev = 0, up = [], down = [];
  for (let i = 0; i < 4000; i++) {
    prev = m.phi; tPrev = m.time;
    m.advance(0.005);
    const cross = (from, to) => tPrev + (0.005 * (0 - from)) / (to - from);   // 线性插值过零时刻
    if (prev < 0 && m.phi >= 0) up.push(cross(prev, m.phi));
    if (prev > 0 && m.phi <= 0) down.push(cross(prev, m.phi));
    close(E(), e0, 1e-7);
  }
  const period = up.length > 2 ? up.at(-1) - up.at(-2) : down.at(-1) - down.at(-2);
  close(period, 2 * Math.PI * Math.sqrt(I / k), 1e-3);
});
