import { useEffect, useRef } from 'react';
import { precarregarSomFogo, tocarSomFogo } from '../ui/trapBurnSound';
import { CardView } from './CardView';
import { shouldReduceMotion } from '../store/settingsStore';
import '../trap-burn.css';

/** Quando a carta ampliada começa a queimar e quanto dura (ms, contados da montagem da sobreposição). */
export const TRAP_BURN_START_MS = 1650;
export const TRAP_BURN_DURATION_MS = 2300;

interface Seed { x: number; y: number; start: number; maxR: number }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; kind: 'flame' | 'ember' | 'smoke'; seed: number }

const SEED_POINTS: ReadonlyArray<readonly [number, number, number]> = [
  // x, y (0–1 da carta), atraso (fração). Começa por baixo e sobe, como o fogo.
  [0.14, 1.02, 0], [0.52, 1.05, 0.02], [0.86, 1.01, 0.05], [0.3, 0.93, 0.1], [0.72, 0.95, 0.13],
  [0.04, 0.72, 0.2], [0.97, 0.68, 0.24], [0.5, 0.8, 0.22], [0.25, 0.52, 0.32], [0.78, 0.46, 0.36],
  [0.5, 0.3, 0.46], [0.16, 0.18, 0.54], [0.86, 0.14, 0.58], [0.5, 0.04, 0.66],
];

/** Mantém o mapa de buracos de queimadura como máscara CSS: cada buraco cresce e se junta aos outros. */
function holeMask(seeds: Seed[], radii: number[]): string {
  return seeds.map((s, i) => `radial-gradient(circle at ${s.x}px ${s.y}px, transparent ${Math.max(0, radii[i]).toFixed(1)}px, #000 ${(Math.max(0, radii[i]) + 1.6).toFixed(1)}px)`).join(',');
}

function scorchLayers(seeds: Seed[], radii: number[], scale: number): string {
  return seeds.map((s, i) => {
    const r = Math.max(0, radii[i]);
    if (r <= 0) return 'linear-gradient(transparent, transparent)';
    const w = scale;
    return `radial-gradient(circle at ${s.x}px ${s.y}px, transparent ${r.toFixed(1)}px, rgba(244,222,255,.98) ${(r + 1.2 * w).toFixed(1)}px, rgba(176,84,255,.95) ${(r + 4 * w).toFixed(1)}px, rgba(74,22,128,.9) ${(r + 9 * w).toFixed(1)}px, rgba(16,4,34,.7) ${(r + 16 * w).toFixed(1)}px, transparent ${(r + 30 * w).toFixed(1)}px)`;
  }).join(',');
}

/** A Fake Trap ampliada pega fogo e queima até virar cinzas (como no Forbidden Memories). Só apresentação. */
export function TrapBurnCard({ cardId }: { cardId: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const scorchRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    precarregarSomFogo();
    if (shouldReduceMotion()) return undefined;
    const box = boxRef.current;
    const card = cardRef.current;
    const scorch = scorchRef.current;
    const canvas = canvasRef.current;
    if (!box || !card || !scorch || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let raf = 0;
    let started = 0;
    let somTocado = false;
    let last = 0;
    let seeds: Seed[] = [];
    let W = 0;
    let H = 0;
    const padX = 0.3;
    const padTop = 0.7;
    const padBottom = 0.12;
    const particles: Particle[] = [];
    const rng = Math.random;

    const layout = () => {
      // offsetWidth/Height ignoram a escala da animação de entrada; as coordenadas ficam na escala natural.
      W = box.offsetWidth;
      H = box.offsetHeight;
      if (!W || !H) return false;
      seeds = SEED_POINTS.map(([fx, fy, start]) => {
        const x = fx * W + (rng() - 0.5) * W * 0.08;
        const y = fy * H + (rng() - 0.5) * H * 0.04;
        const far = Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y));
        return { x, y, start: start + (rng() - 0.5) * 0.03, maxR: far * 1.04 };
      });
      const cw = Math.ceil(W * (1 + padX * 2));
      const ch = Math.ceil(H * (1 + padTop + padBottom));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
      canvas.style.left = `${-W * padX}px`;
      canvas.style.top = `${-H * padTop}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      return true;
    };

    const spawn = (dt: number, radii: number[], p: number) => {
      const unit = W / 150;
      seeds.forEach((s, i) => {
        const r = radii[i];
        if (r <= 1 || r > s.maxR * 0.98) return;
        const n = (dt * 60 * (0.9 + r / (H * 0.35))) * 1.25;
        for (let k = 0; k < n + (rng() < n % 1 ? 1 : 0); k++) {
          const a = rng() * Math.PI * 2;
          const x = s.x + Math.cos(a) * (r + rng() * 4 * unit);
          const y = s.y + Math.sin(a) * (r + rng() * 4 * unit);
          if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
          if (seeds.some((o, j) => j !== i && Math.hypot(x - o.x, y - o.y) < radii[j] - 3)) continue;
          const roll = rng();
          particles.push(roll < 0.62
            ? { x, y, vx: (rng() - 0.5) * 22 * unit, vy: -(90 + rng() * 120) * unit, life: 0.6 + rng() * 0.6, age: 0, size: (11 + rng() * 14) * unit, kind: 'flame', seed: rng() }
            : roll < 0.9
              ? { x, y, vx: (rng() - 0.5) * 50 * unit, vy: -(70 + rng() * 120) * unit, life: 0.9 + rng() * 0.9, age: 0, size: (0.8 + rng() * 1.4) * unit, kind: 'ember', seed: rng() }
              : { x, y, vx: (rng() - 0.5) * 16 * unit, vy: -(30 + rng() * 40) * unit, life: 1 + rng() * 0.8, age: 0, size: (9 + rng() * 10) * unit, kind: 'smoke', seed: rng() });
        }
      });
      if (particles.length > 520) particles.splice(0, particles.length - 520);
      void p;
    };

    const draw = (dt: number, fade: number) => {
      const ox = W * padX;
      const oy = H * padTop;
      ctx.clearRect(0, 0, W * (1 + padX * 2), H * (1 + padTop + padBottom));
      ctx.globalCompositeOperation = 'source-over';
      for (const q of particles) {
        if (q.kind !== 'smoke') continue;
        const t = q.age / q.life;
        ctx.fillStyle = `rgba(34,24,50,${0.28 * (1 - t) * fade})`;
        ctx.beginPath(); ctx.arc(ox + q.x, oy + q.y, q.size * (0.8 + t * 1.4), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const q of particles) {
        const t = q.age / q.life;
        if (q.kind === 'flame') {
          const rad = q.size * (1 - t * 0.7);
          const g = ctx.createRadialGradient(ox + q.x, oy + q.y, 0, ox + q.x, oy + q.y, rad);
          g.addColorStop(0, `rgba(255,${Math.round(250 - t * 90)},${Math.round(190 - t * 160)},${(1 - t) * 0.5 * fade})`);
          g.addColorStop(0.45, `rgba(${Math.round(160 - t * 50)},${Math.round(60 - t * 30)},${Math.round(240 - t * 60)},${(1 - t) * 0.5 * fade})`);
          g.addColorStop(1, 'rgba(70,10,150,0)');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(ox + q.x, oy + q.y, rad, 0, Math.PI * 2); ctx.fill();
        } else if (q.kind === 'ember') {
          const flick = 0.55 + 0.45 * Math.sin((q.age + q.seed) * 38);
          ctx.fillStyle = `rgba(${Math.round(220 - t * 60)},${Math.round(150 - t * 70)},255,${(1 - t) * flick * fade})`;
          ctx.fillRect(ox + q.x - q.size / 2, oy + q.y - q.size / 2, q.size, q.size);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      for (let i = particles.length - 1; i >= 0; i--) {
        const q = particles[i];
        q.age += dt;
        if (q.age >= q.life) { particles.splice(i, 1); continue; }
        q.x += (q.vx + Math.sin((q.age + q.seed * 6) * 9) * 10) * dt;
        q.y += q.vy * dt;
        if (q.kind === 'flame') q.vy *= 1 - 0.8 * dt;
      }
    };

    const frame = (now: number) => {
      if (!started) { started = now; last = now; }
      const elapsed = now - started - TRAP_BURN_START_MS;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = Math.min(1, Math.max(0, elapsed / TRAP_BURN_DURATION_MS));
      if (elapsed >= 0 && !somTocado) { somTocado = true; tocarSomFogo(); }
      if (elapsed >= 0) {
        const eased = p * p * (3 - 2 * p) * 0.35 + p * 0.65;
        const radii = seeds.map((s) => {
          const local = Math.min(1, Math.max(0, (eased - s.start) / (1 - s.start)));
          return Math.pow(local, 1.45) * s.maxR * (1 + Math.sin(now / 90 + s.x) * 0.012);
        });
        const mask = holeMask(seeds, radii);
        card.style.maskImage = mask;
        card.style.setProperty('-webkit-mask-image', mask);
        card.style.maskComposite = 'intersect';
        card.style.setProperty('-webkit-mask-composite', 'source-in');
        scorch.style.backgroundImage = scorchLayers(seeds, radii, W / 150);
        scorch.style.maskImage = mask;
        scorch.style.setProperty('-webkit-mask-image', mask);
        scorch.style.maskComposite = 'intersect';
        scorch.style.setProperty('-webkit-mask-composite', 'source-in');
        card.style.filter = `brightness(${(1 - p * 0.42).toFixed(3)}) sepia(${(p * 0.7).toFixed(3)}) saturate(${(1 + p * 0.4).toFixed(2)})`;
        box.style.setProperty('--burn-glow', (0.25 + 0.75 * Math.sin(Math.min(1, p * 1.6) * Math.PI * 0.5)).toFixed(3));
        spawn(dt, radii, p);
        const fade = p < 0.86 ? 1 : Math.max(0, 1 - (p - 0.86) / 0.14);
        draw(dt, fade);
        if (p >= 1 && particles.length === 0) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
      }
      raf = requestAnimationFrame(frame);
    };

    if (!layout()) return undefined;
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="trap-burn" ref={boxRef} data-testid="trap-burn">
      <canvas className="trap-burn__fire" ref={canvasRef} aria-hidden="true" />
      <div className="trap-burn__card" ref={cardRef}>
        <CardView cardId={cardId} showLevelStars className="terrain-spell-card-view" />
      </div>
      <div className="trap-burn__scorch" ref={scorchRef} aria-hidden="true" />
    </div>
  );
}
