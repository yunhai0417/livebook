// 杠杆平衡的转动模型（纯 JS，不依赖浏览器）：活页 leverbalance.js 用，测试在 tests/leverbalance.test.js。
// 转动方程 I·φ'' = τ·cosφ − M·g·d·sinφ − c·φ'：
//   τ 是两侧钩码对支点的净力矩（左沉为正）；重心略低于支点（d > 0），偏离水平时有回正力矩，水平位置稳定；
//   φ 限幅在 ±limit，到头反弹（杠杆搁在支架上，转不过去）。
// 一格 grid 米、每钩码 fHook 牛、每侧 holes 个挂点；钩码质量按 m = F/g 折算进转动惯量。
const G = 9.8;

export class LeverBalance {
  constructor({ fHook = 0.5, grid = 0.02, holes = 10, barMass = 0.12, barLength = 0.52, comOffset = 0.01, damping = 0.012, limit = 0.3, substeps = 6 } = {}) {
    this.p = { fHook, grid, holes, barMass, barLength, comOffset, damping, limit, substeps };
    this.stacks = { '-1': { pos: 3, n: 0 }, '1': { pos: 2, n: 0 } };   // 每侧：挂在第几格、几个钩码
    this.phi = 0;            // 偏离水平的角（rad，正 = 左端下沉）
    this.omega = 0;
    this.time = 0;
    this.balancedT = 0;      // 连续保持水平静止平衡的时长
  }

  /** 挂码：side -1 左 / 1 右，pos 离支点第几格，n 个（0 = 这一侧取完）。上限（每侧格数、最多叠几个）由活页层管。 */
  hang(side, pos, n) { this.stacks[side].pos = pos; this.stacks[side].n = n; this.balancedT = 0; }
  clear() { for (const side of [-1, 1]) this.stacks[side].n = 0; this.balancedT = 0; }

  /** 钩码净力矩（N·m，左沉为正；不含重心回正与阻尼项） */
  torque() {
    let t = 0;
    for (const side of [-1, 1]) { const s = this.stacks[side]; t += -side * s.n * this.p.fHook * s.pos * this.p.grid; }
    return t;
  }

  /** 转动惯量：杠杆（细杆绕中心）+ 挂上去的钩码 m·x² */
  inertia() {
    let I = (this.p.barMass * this.p.barLength ** 2) / 12;
    for (const side of [-1, 1]) { const s = this.stacks[side]; I += (s.n * this.p.fHook / G) * (s.pos * this.p.grid) ** 2; }
    return I;
  }

  advance(dt) {
    const { barMass, comOffset: d, damping: c, limit, substeps } = this.p;
    const h = dt / substeps;
    for (let i = 0; i < substeps; i++) {
      const alpha = (this.torque() * Math.cos(this.phi) - barMass * G * d * Math.sin(this.phi) - c * this.omega) / this.inertia();
      this.omega += alpha * h;
      this.phi += this.omega * h;
      if (this.phi > limit) { this.phi = limit; this.omega = Math.min(0, this.omega) * -0.2; }
      if (this.phi < -limit) { this.phi = -limit; this.omega = Math.max(0, this.omega) * -0.2; }
    }
    this.time += dt;
    const level = Math.abs(this.phi) < 0.012 && Math.abs(this.omega) < 0.03 && Math.abs(this.torque()) < 1e-9;
    const hasBoth = this.stacks['-1'].n > 0 && this.stacks['1'].n > 0;
    this.balancedT = level && hasBoth ? this.balancedT + dt : 0;
  }

  /** 水平静止平衡（要连续保持 ≥ 0.25 s 才算，和画面上“✓ 平衡”同一个判据） */
  get balanced() { return this.balancedT > 0.25; }
}
