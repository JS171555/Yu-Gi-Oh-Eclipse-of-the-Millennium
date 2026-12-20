import { DOORWAY, PALETTE, TORCHES } from './config';
import { TAU, rgba } from './math';

/**
 * Pool fixo (zero alocação por frame):
 *  kind 0 = poeira dourada que sobe da soleira
 *  kind 1 = faíscas/brasas que saem das chamas
 */
export class ParticleSystem {
  private readonly n: number;
  private readonly x: Float32Array; private readonly y: Float32Array;
  private readonly vx: Float32Array; private readonly vy: Float32Array;
  private readonly age: Float32Array; private readonly life: Float32Array;
  private readonly size: Float32Array; private readonly phase: Float32Array;
  private readonly kind: Uint8Array;
  private accDoor = 0;
  private readonly accTorch = [0, 0];

  constructor(capacity: number, private readonly rnd: () => number) {
    this.n = capacity;
    this.x = new Float32Array(capacity); this.y = new Float32Array(capacity);
    this.vx = new Float32Array(capacity); this.vy = new Float32Array(capacity);
    this.age = new Float32Array(capacity); this.life = new Float32Array(capacity);
    this.size = new Float32Array(capacity); this.phase = new Float32Array(capacity);
    this.kind = new Uint8Array(capacity);
  }

  clear(): void { this.life.fill(0); this.accDoor = 0; this.accTorch[0] = this.accTorch[1] = 0; }

  private spawn(kind: 0 | 1, x: number, y: number, vx: number, vy: number, life: number, size: number): void {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] > 0) continue;
      this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy;
      this.age[i] = 0; this.life[i] = life; this.size[i] = size;
      this.phase[i] = this.rnd() * TAU; this.kind[i] = kind;
      return;
    }
  }

  update(dt: number, doorAmt: number, torchAmt: ReadonlyArray<number>, quality: number, emit: boolean): void {
    const r = this.rnd;
    if (emit) {
      this.accDoor += dt * 18 * doorAmt * quality;
      while (this.accDoor >= 1) {
        this.accDoor -= 1;
        this.spawn(0, DOORWAY.x0 + 10 + r() * (DOORWAY.x1 - DOORWAY.x0 - 20), DOORWAY.y1 - 4,
          (r() - 0.5) * 8, -(14 + r() * 34), 1.8 + r() * 1.4, 0.9 + r() * 1.4);
      }
      for (let i = 0; i < TORCHES.length; i++) {
        this.accTorch[i] += dt * 26 * torchAmt[i] * quality;
        const T = TORCHES[i];
        while (this.accTorch[i] >= 1) {
          this.accTorch[i] -= 1;
          this.spawn(1, T.x + (r() - 0.5) * T.w * 1.2, T.y - T.h * (0.3 + r() * 0.5),
            (r() - 0.5) * 22, -(34 + r() * 60), 0.9 + r() * 1.3, 0.8 + r() * 1.6);
        }
      }
    }
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) { this.life[i] = 0; continue; }
      this.x[i] += (this.vx[i] + Math.sin(this.age[i] * (this.kind[i] ? 4.5 : 2.4) + this.phase[i]) * (this.kind[i] ? 14 : 6)) * dt;
      this.y[i] += this.vy[i] * dt;
    }
  }

  draw(ctx: CanvasRenderingContext2D, alpha: number): void {
    const [gr, gg, gb] = PALETTE.gold;
    const [hr, hg, hb] = PALETTE.hot;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      const u = this.age[i] / this.life[i];
      const f = Math.sin(Math.PI * u);
      const a = f * (0.65 + 0.35 * Math.sin(this.age[i] * 11 + this.phase[i])) * alpha;
      const s = this.size[i] * (0.7 + 0.3 * f);
      const ember = this.kind[i] === 1;
      ctx.fillStyle = ember ? rgba(255, 110, 20, a * 0.3) : rgba(gr, gg, gb, a * 0.26);
      ctx.beginPath(); ctx.arc(this.x[i], this.y[i], s * 3, 0, TAU); ctx.fill();
      ctx.fillStyle = ember ? rgba(255, 210, 110, a * 0.95) : rgba(hr, hg, hb, a * 0.95);
      ctx.beginPath(); ctx.arc(this.x[i], this.y[i], s * 0.85, 0, TAU); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
}
