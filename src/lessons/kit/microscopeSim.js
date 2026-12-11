// 显微镜操作模型（纯 JS，不依赖浏览器）：活页 microscope.js 用，测试在 tests/microscope.test.js。
// 课本：人教版《生物学 七年级上册》P12–16——放大倍数 = 目镜 × 物镜；倍数越大物像越大、视野范围越小；
// 低倍对光 → 放片 → 侧视降镜筒 → 目镜观察升镜筒找像 → 高倍先移到视野中央、只用细准焦螺旋调焦。
// 数值是本活页的仿真设定（mm）：物镜齐焦（换镜后失焦量在细准焦量程内），倍数越高工作距离越短、焦深越窄、视野越暗。
export const EYEPIECE = 10;                     // 目镜固定 10×（课本图1-11 标注）
export const OBJECTIVES = [4, 10, 40];          // 三个物镜（课本图1-11 标注），低倍 = 4×
export const FOCAL = [8.0, 7.4, 7.0];           // 各物镜对焦时物镜前端离玻片上表面的距离（齐焦：相差 ≤ 细准焦量程）
const DOF = [2.4, 0.85, 0.22];                  // 焦深：偏出这个距离物像全糊。倍数越高越浅
const DIM = [1, 0.82, 0.52];                    // 高倍视野更暗（同光线下）
export const SLIDE_T = 1.2;                     // 玻片厚度：放上载物台后，观察面抬高这么多
const CRASH_GAP = 1.0;                          // 物镜前端离玻片 ≤ 1 mm：镜头要压到玻片了
export const COARSE_STEP = 0.8;                 // 粗准焦螺旋动一格走的距离（> 40× 焦深：高倍不能用它调焦）
export const FINE_RANGE = 1.6;                  // 细准焦螺旋的量程（±）
const FOV4 = 4.5;                               // 4× 物镜的视野直径（mm）
const CELL = 0.09;                              // 玻片上细胞的大小（mm）：可见细胞数 = 视野 ÷ 细胞
const MIRROR_BEST = 0.72;                       // 反光镜在这个角度最亮
const LIGHT_OK = 0.55;                          // “明亮的圆形视野”的亮度线

const clamp01 = (v) => Math.min(1, Math.max(0, v));

export class Microscope {
  constructor() { this.reset(); }

  /** 回到第一次打开的样子 */
  reset() {
    this.objIdx = 1;              // 转换器停在 10×（要先转回低倍 4×，课本步骤❶）
    this.mirror = 0.2;            // 反光镜角度 0..1：先偏着，对光要转
    this.iris = 0.35;             // 遮光器光圈：先小光圈，对光要调大（步骤❷）
    this.slide = { placed: false, x: 0, y: 0 };   // 玻片：放上没有、在载物台上偏离通光孔多少（mm）
    this.tube = 18;               // 镜筒位置：物镜前端离载物台面的高度（mm），降镜筒 = 减小
    this.fine = 0;                // 细准焦螺旋：±FINE_RANGE 的微调
    this.crashed = false;         // 镜头压到过玻片（警过一次就算，升上去解除警示）
    this.lowSeen = false;         // 4× 看清过物像
    this.highSeen = false;        // 40× 看清过物像
    this.seenT = 0;
  }

  get obj() { return OBJECTIVES[this.objIdx]; }
  /** 总放大倍数 = 目镜 × 物镜 */
  get magnification() { return EYEPIECE * this.obj; }
  /** 物镜前端到玻片上表面的距离（没放玻片时到载物台面） */
  get gap() { return this.tube - (this.slide.placed ? SLIDE_T : 0); }
  /** 焦距误差（mm，绝对值）：0 = 正焦 */
  get focusError() { return Math.abs(this.gap + this.fine - FOCAL[this.objIdx]); }

  /** 亮度 0..1：反光镜角度 × 光圈 × 物镜（高倍更暗） */
  brightness() {
    const m = Math.exp(-(((this.mirror - MIRROR_BEST) / 0.18) ** 2));
    return m * (0.12 + 0.88 * this.iris) * DIM[this.objIdx];
  }
  /** 对光达标：明亮的圆形视野（要求在低倍物镜下调好） */
  get lightOk() { return this.objIdx === 0 && this.brightness() >= LIGHT_OK; }
  /** 清晰度 0..1：0 全糊、1 最清晰 */
  sharpness() { return clamp01(1 - this.focusError / DOF[this.objIdx]); }
  /** 看清物像：片上、对上光、够清晰 */
  get focused() { return this.slide.placed && this.brightness() > 0.25 && this.sharpness() >= 0.85; }
  /** 视野直径（mm）：倍数越高视野越小 */
  get fov() { return (FOV4 * 4) / this.obj; }
  /** 视野里能看到的细胞数（约） */
  get visibleCells() { return this.fov / CELL; }

  /** 倒像：玻片往哪边移，像往反边移（旋转 180°） */
  imageShift(dx, dy) { return { x: -dx, y: -dy }; }

  /** 转换器转到第 i 个物镜（只能转，不能用手扳镜头） */
  setObjective(i) { this.objIdx = i; }

  /** 粗准焦螺旋：连续升降；镜头压到玻片就顶住（crashed 警示） */
  moveCoarse(mm) {
    this.tube = Math.max(CRASH_GAP + (this.slide.placed ? SLIDE_T : 0), Math.min(24, this.tube + mm));
    if (this.slide.placed && this.tube <= CRASH_GAP + SLIDE_T + 1e-9) this.crashed = true;
  }
  /** 细准焦螺旋：只在 ±FINE_RANGE 内微调 */
  moveFine(mm) { this.fine = Math.max(-FINE_RANGE, Math.min(FINE_RANGE, this.fine + mm)); }

  /** 放 / 拿玻片；放上后偏在载物台边上，要拖到通光孔中心（步骤❸） */
  placeSlide(on) { this.slide.placed = on; if (!on) { this.slide.x = 0; this.slide.y = 0; } }
  moveSlide(dx, dy) { this.slide.x += dx; this.slide.y += dy; }

  /** 连续看清 0.3 s 才算“看清物像”（防扫过焦面误记） */
  advance(dt) {
    if (this.focused) {
      this.seenT += dt;
      if (this.seenT >= 0.3) { if (this.objIdx === 0) this.lowSeen = true; if (this.objIdx === 2) this.highSeen = true; }
    } else this.seenT = 0;
  }
}
