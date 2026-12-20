import { ANCHORS, PALETTE } from './config';
import { TAU, rgba } from './math';

/**
 * Pool fixo de partículas (zero alocação por frame).
 *  kind 0: brasas mágicas que sobem da entrada
 *  kind 1: faíscas que se desprendem do cristal e caem devagar
 */
export class ParticleSystem {
  private readonly n: number;
  private readonly x: Float32Array;
  private readonly y: Float32Array;
  private readonly vx: Float32Array;
  private readonly vy: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  private readonly size: Float32Array;
  private readonly phase: Float32Array;
  private readonly kind: Uint8Array;
  private doorAcc = 0;
  private crystalAcc = 0;

  constructor(capacity: number, private readonly rnd: () => number) {
    this.n = capacity;
    this.x = new Float32Array(capacity);
    this.y = new Float32Array(capacity);
    this.vx = new Float32Array(capacity);
    this.vy = new Float32Array(capacity);
    this.age = new Float32Array(capacity);
    this.life = new Float32Array(capacity); // 0 = livre
    this.size = new Float32Array(capacity);
    this.phase = new Float32Array(capacity);
    this.kind = new Uint8Array(capacity);
  }

  clear(): void {
    this.life.fill(0);
    this.doorAcc = this.crystalAcc = 0;
  }

  private spawn(kind: 0 | 1, x: number, y: number, vx: number, vy: number, life: number, size: number): void {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) {
        this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy;
        this.age[i] = 0; this.life[i] = life; this.size[i] = size;
        this.phase[i] = this.rnd() * TAU; this.kind[i] = kind;
        return;
      }
    }
  }

  update(dt: number, doorAmt: number, crystalAmt: number, quality: number, emit: boolean): void {
    const r = this.rnd;
    if (emit) {
      this.doorAcc += dt * 16 * doorAmt * quality;
      this.crystalAcc += dt * 10 * crystalAmt * quality;
      while (this.doorAcc >= 1) {
        this.doorAcc -= 1;
        this.spawn(0, ANCHORS.door.x + (r() - 0.5) * 14, 168 + r() * 4,
          (r() - 0.5) * 5 - 1.5, -(11 + r() * 15), 1.5 + r() * 1.2, 0.7 + r() * 1.1);
      }
      while (this.crystalAcc >= 1) {
        this.crystalAcc -= 1;
        const a = r() * TAU;
        this.spawn(1, ANCHORS.crystal.x + Math.cos(a) * 9, ANCHORS.crystal.y + (r() - 0.3) * 18,
          Math.cos(a) * 4, 3 + r() * 6, 1.2 + r() * 1.0, 0.6 + r() * 0.9);
      }
    }
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) { this.life[i] = 0; continue; }
      const wob = Math.sin(this.age[i] * 3.2 + this.phase[i]);
      this.x[i] += (this.vx[i] + wob * 3.2) * dt;
      this.y[i] += this.vy[i] * dt;
      if (this.kind[i] === 0) this.vx[i] *= 1 - 0.4 * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D, alpha: number): void {
    const [gr, gg, gb] = PALETTE.glow;
    const [hr, hg, hb] = PALETTE.glowHot;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.n; i++) {
      const life = this.life[i];
      if (life <= 0) continue;
      const u = this.age[i] / life;
      const f = Math.sin(Math.PI * u);
      const tw = 0.65 + 0.35 * Math.sin(this.age[i] * 12 + this.phase[i]);
      const a = f * tw * alpha;
      const s = this.size[i] * (0.65 + 0.35 * f);
      ctx.fillStyle = rgba(gr, gg, gb, a * 0.28);
      ctx.beginPath();
      ctx.arc(this.x[i], this.y[i], s * 2.6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(hr, hg, hb, a * 0.95);
      ctx.beginPath();
      ctx.arc(this.x[i], this.y[i], s * 0.8, 0, TAU);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}
