import { useEffect, useRef } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';
import { HALL_ART, HALL_BEAM_TOP, HALL_EYE, HALL_FLAMES, coverTransform, flicker } from '../ui/menuAmbience';

interface Particle { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number; seed: number }

const TARGET_FRAME_MS = 1000 / 30;
const MAX_EMBERS = 70;
const MAX_SMOKE = 16;
const MAX_DUST = 44;

function makeSprite(size: number, stops: [number, string][]): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const ctx = sprite.getContext('2d')!;
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return sprite;
}

/**
 * Animação ambiente do salão: respiração da luz, chamas tremulando, brasas, fumaça e poeira dourada no feixe.
 * Um único canvas com composição aditiva; 30 fps, pausa quando a aba está oculta e some com movimento reduzido.
 */
export function MenuAmbience() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || shouldReduceMotion()) return undefined;

    const glow = makeSprite(128, [[0, 'rgba(255,214,140,1)'], [0.35, 'rgba(255,150,50,.55)'], [1, 'rgba(255,100,20,0)']]);
    const tongue = makeSprite(128, [[0, 'rgba(255,246,200,.95)'], [0.4, 'rgba(255,176,60,.6)'], [1, 'rgba(255,90,10,0)']]);
    const smokeSprite = makeSprite(192, [[0, 'rgba(176,168,205,.5)'], [0.55, 'rgba(120,112,160,.2)'], [1, 'rgba(90,84,130,0)']]);
    const gold = makeSprite(64, [[0, 'rgba(255,236,170,1)'], [0.4, 'rgba(255,200,90,.45)'], [1, 'rgba(255,180,60,0)']]);

    let width = 0;
    let height = 0;
    let frame = 0;
    let last = 0;
    let time = 0;
    let running = true;
    const embers: Particle[] = [];
    const smoke: Particle[] = [];
    const dust: Particle[] = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.25);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    const spawnEmber = () => {
      const flame = HALL_FLAMES[Math.floor(Math.random() * HALL_FLAMES.length)];
      embers.push({ x: flame.x + rand(-18, 18) * flame.size, y: flame.y - 20 * flame.size, vx: rand(-10, 10), vy: rand(-70, -35), life: rand(1.4, 3), age: 0, size: rand(1.2, 3), seed: Math.random() * 10 });
    };
    const spawnSmoke = () => {
      const side = Math.random() < 0.5 ? -1 : 1;
      const nearFlame = Math.random() < 0.45;
      const x = nearFlame ? (side < 0 ? HALL_FLAMES[0].x : HALL_FLAMES[1].x) + rand(-30, 30) : (side < 0 ? rand(40, 200) : rand(1030, 1190));
      const y = nearFlame ? HALL_FLAMES[0].y - 40 : rand(930, 1090);
      smoke.push({ x, y, vx: rand(-6, 6) + (nearFlame ? 0 : -side * 4), vy: rand(-16, -8), life: rand(7, 12), age: 0, size: rand(110, 200), seed: Math.random() * 10 });
    };
    const spawnDust = () => {
      dust.push({ x: rand(380, 860), y: rand(0, 900), vx: rand(-3, 3), vy: rand(2, 8), life: rand(6, 12), age: 0, size: rand(2, 5), seed: Math.random() * 10 });
    };
    // Estado inicial já "em andamento": nada de começar vazio.
    for (let i = 0; i < 12; i += 1) { spawnSmoke(); smoke[i].age = Math.random() * smoke[i].life; }
    for (let i = 0; i < MAX_DUST; i += 1) { spawnDust(); dust[i].age = Math.random() * dust[i].life; }

    const step = (dt: number) => {
      time += dt;
      if (embers.length < MAX_EMBERS && Math.random() < dt * 30) spawnEmber();
      if (smoke.length < MAX_SMOKE && Math.random() < dt * 1.4) spawnSmoke();
      if (dust.length < MAX_DUST && Math.random() < dt * 8) spawnDust();
      for (const list of [embers, smoke, dust]) {
        for (let i = list.length - 1; i >= 0; i -= 1) {
          const p = list[i];
          p.age += dt;
          if (p.age >= p.life) { list.splice(i, 1); continue; }
          p.x += (p.vx + Math.sin(time * 1.6 + p.seed) * (list === embers ? 14 : 4)) * dt;
          p.y += p.vy * dt;
        }
      }
    };

    const draw = () => {
      const { scale, offsetX, offsetY } = coverTransform(width, height);
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      // Fumaça: tons lilás, composição de tela para clarear sem lavar a imagem.
      ctx.globalCompositeOperation = 'screen';
      for (const p of smoke) {
        const t = p.age / p.life;
        const alpha = Math.sin(Math.PI * t) * 0.2;
        const size = p.size * (1 + t * 1.5);
        ctx.globalAlpha = alpha;
        ctx.drawImage(smokeSprite, p.x - size / 2, p.y - size / 2, size, size);
      }

      ctx.globalCompositeOperation = 'lighter';

      // Feixe de luz: raios que respiram em ritmos diferentes.
      const breath = 0.5 + 0.5 * Math.sin(time * 0.7);
      for (let i = 0; i < 6; i += 1) {
        const spread = (i - 2.5) * 150;
        const alpha = 0.035 + 0.05 * flicker(time * 0.22, i * 3.1) + 0.015 * breath;
        const gradient = ctx.createLinearGradient(0, 0, 0, 900);
        gradient.addColorStop(0, `rgba(255,236,176,${alpha * 1.7})`);
        gradient.addColorStop(1, 'rgba(255,220,150,0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(HALL_BEAM_TOP.x + (i - 2.5) * 26, HALL_BEAM_TOP.y);
        ctx.lineTo(HALL_BEAM_TOP.x + (i - 2.5) * 26 + 34, HALL_BEAM_TOP.y);
        ctx.lineTo(HALL_BEAM_TOP.x + spread + 90, 900);
        ctx.lineTo(HALL_BEAM_TOP.x + spread - 60, 900);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 0.16 + 0.1 * breath;
      ctx.drawImage(glow, HALL_BEAM_TOP.x - 360, -300, 720, 700);

      // Olho do milênio: pulso dourado lento.
      ctx.globalAlpha = 0.1 + 0.1 * (0.5 + 0.5 * Math.sin(time * 1.25));
      ctx.drawImage(glow, HALL_EYE.x - 260, HALL_EYE.y - 220, 520, 440);

      // Chamas: halo que oscila, língua de fogo que balança e luz refletida no mármore ao redor.
      HALL_FLAMES.forEach((flame, index) => {
        const f = flicker(time, index + 1);
        const sway = Math.sin(time * 5.4 + index * 2) * 6 * flame.size;
        ctx.globalAlpha = 0.4 + 0.4 * f;
        const halo = 300 * flame.size * (0.92 + 0.14 * f);
        ctx.drawImage(glow, flame.x - halo / 2, flame.y - halo / 2 - 10, halo, halo);
        ctx.globalAlpha = 0.42 + 0.4 * f;
        const w = 62 * flame.size * (0.9 + 0.2 * (1 - f));
        const h = 118 * flame.size * (0.88 + 0.26 * f);
        ctx.drawImage(tongue, flame.x - w / 2 + sway * 0.4, flame.y - h * 0.62, w, h);
        ctx.globalAlpha = 0.07 + 0.08 * f;
        const wash = 620 * flame.size;
        ctx.drawImage(glow, flame.x - wash / 2, flame.y - wash / 2 + 90, wash, wash * 0.8);
      });

      // Brasas subindo.
      for (const p of embers) {
        const t = p.age / p.life;
        ctx.globalAlpha = Math.min(1, (1 - t) * 1.4) * (0.55 + 0.45 * flicker(time * 1.5, p.seed));
        const s = p.size * 5;
        ctx.drawImage(glow, p.x - s / 2, p.y - s / 2, s, s);
      }

      // Poeira dourada atravessando o feixe.
      for (const p of dust) {
        const t = p.age / p.life;
        ctx.globalAlpha = Math.sin(Math.PI * t) * (0.25 + 0.5 * flicker(time * 0.8, p.seed));
        const s = p.size * 3;
        ctx.drawImage(gold, p.x - s / 2, p.y - s / 2, s, s);
      }

      // Círculo dourado do piso respirando.
      ctx.globalAlpha = 0.06 + 0.07 * (0.5 + 0.5 * Math.sin(time * 0.9 + 1));
      ctx.drawImage(glow, 320, 1090, 600, 160);

      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = (now: number) => {
      if (!running) return;
      frame = requestAnimationFrame(loop);
      if (now - last < TARGET_FRAME_MS) return;
      const dt = Math.min((now - (last || now - TARGET_FRAME_MS)) / 1000, 0.1);
      last = now;
      step(dt);
      draw();
    };
    const onVisibility = () => {
      if (document.hidden) { running = false; cancelAnimationFrame(frame); return; }
      if (!running) { running = true; last = 0; frame = requestAnimationFrame(loop); }
    };
    document.addEventListener('visibilitychange', onVisibility);
    frame = requestAnimationFrame(loop);
    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return <canvas ref={canvasRef} className="main-menu__ambience" aria-hidden="true" data-art={`${HALL_ART.width}x${HALL_ART.height}`} />;
}
