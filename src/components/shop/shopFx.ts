import { shouldReduceMotion } from '../../store/settingsStore';

const STAR_SRC = '/assets/ranked/star.webp';
const STAR_COUNT = 5;
const FLIGHT_MS = 780;
const STAGGER_MS = 85;

/** Tempo total até a última estrela chegar ao contador. */
export const STAR_FLIGHT_TOTAL_MS = FLIGHT_MS + STAGGER_MS * (STAR_COUNT - 1);

/**
 * Estrelas saem da carta vendida e voam em arco até o contador de Stars.
 * Usa só transform/opacity (compositor) via Web Animations: leve em celulares.
 * Resolve quando a última estrela chega; `onArrive` dispara a cada chegada.
 */
export function flyStarsToCounter(from: DOMRect, to: DOMRect, onArrive?: () => void): Promise<void> {
  if (typeof document === 'undefined' || shouldReduceMotion() || typeof Element.prototype.animate !== 'function') return Promise.resolve();
  const size = 26;
  const sx = from.left + from.width / 2 - size / 2;
  const sy = from.top + from.height / 2 - size / 2;
  const tx = to.left + to.width / 2 - size / 2;
  const ty = to.top + to.height / 2 - size / 2;
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;z-index:200;pointer-events:none;overflow:hidden';
  document.body.appendChild(layer);
  const flights = Array.from({ length: STAR_COUNT }, (_, i) => {
    const star = document.createElement('img');
    star.src = STAR_SRC; star.width = size; star.height = size; star.alt = ''; star.decoding = 'async';
    star.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;opacity:0;will-change:transform,opacity;filter:drop-shadow(0 0 8px rgba(245,217,143,.9))`;
    layer.appendChild(star);
    // Cada estrela abre um arco diferente (para os lados e para cima) antes de descer ao contador.
    const spread = (i - (STAR_COUNT - 1) / 2) * 46;
    const mx = (sx + tx) / 2 + spread;
    const my = Math.min(sy, ty) - 70 - Math.abs(spread) * 0.25;
    const animation = star.animate([
      { transform: `translate(${sx}px,${sy}px) scale(.4) rotate(0deg)`, opacity: 0, offset: 0 },
      { transform: `translate(${sx + spread * 0.3}px,${sy - 16}px) scale(1.15) rotate(90deg)`, opacity: 1, offset: 0.16 },
      { transform: `translate(${mx}px,${my}px) scale(1.05) rotate(220deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${tx}px,${ty}px) scale(.6) rotate(360deg)`, opacity: 1, offset: 0.92 },
      { transform: `translate(${tx}px,${ty}px) scale(.2) rotate(380deg)`, opacity: 0, offset: 1 },
    ], { duration: FLIGHT_MS, delay: i * STAGGER_MS, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'both' });
    return animation.finished.then(() => { onArrive?.(); }).catch(() => undefined);
  });
  return Promise.all(flights).then(() => { layer.remove(); });
}
