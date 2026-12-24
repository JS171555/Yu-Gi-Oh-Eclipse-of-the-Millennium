import { useEffect, useRef } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';

/** Quantidade de flocos proporcional à área (limitada para manter o menu leve em telas grandes e no celular). */
export function snowFlakeCount(width: number, height: number): number {
  return Math.max(24, Math.min(130, Math.round((width * height) / 11_000)));
}

interface Flake {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  phase: number;
  sway: number;
  alpha: number;
}

function makeFlake(width: number, height: number, anywhere: boolean): Flake {
  const depth = Math.random();
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -10 - Math.random() * 40,
    radius: 1 + depth * depth * 3.4,
    speed: 22 + depth * 58,
    drift: 6 + Math.random() * 10,
    phase: Math.random() * Math.PI * 2,
    sway: 0.6 + Math.random() * 1.1,
    alpha: 0.35 + depth * 0.55,
  };
}

/** Neve caindo sobre o fundo do menu: um único canvas decorativo (sem eventos de ponteiro), pausado quando a aba fica oculta. */
export function SnowFall({ className = 'main-menu__snow' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context || shouldReduceMotion()) return undefined;

    // Sprite do floco pré-renderizado (círculo macio): desenhar a imagem é muito mais barato que gradientes por quadro.
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 32;
    const spriteContext = sprite.getContext('2d');
    if (!spriteContext) return undefined;
    const glow = spriteContext.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.45, 'rgba(255,255,255,.75)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    spriteContext.fillStyle = glow;
    spriteContext.fillRect(0, 0, 32, 32);

    let width = 0;
    let height = 0;
    let flakes: Flake[] = [];
    let frame = 0;
    let last = 0;
    let wind = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const target = snowFlakeCount(width, height);
      if (flakes.length > target) flakes.length = target;
      while (flakes.length < target) flakes.push(makeFlake(width, height, true));
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      wind = Math.sin(now / 5200) * 12;
      context.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        flake.phase += dt * flake.sway;
        flake.y += flake.speed * dt;
        flake.x += (Math.sin(flake.phase) * flake.drift + wind * (0.4 + flake.radius / 4)) * dt;
        if (flake.y - flake.radius > height || flake.x < -20 || flake.x > width + 20) {
          Object.assign(flake, makeFlake(width, height, false));
          if (flake.x < 0 || flake.x > width) flake.x = Math.random() * width;
        }
        const size = flake.radius * 4;
        context.globalAlpha = flake.alpha;
        context.drawImage(sprite, flake.x - size / 2, flake.y - size / 2, size, size);
      }
      context.globalAlpha = 1;
      frame = window.requestAnimationFrame(tick);
    };

    resize();
    frame = window.requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} className={className} data-testid="menu-snow" aria-hidden="true" />;
}
