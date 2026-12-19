import { db } from '../data';
import { areEffectsDisabled, shouldReduceMotion } from '../store/settingsStore';
import type { GameEvent } from '../types/game';
import { otherPlayer, type PlayerId } from '../types/player';

/**
 * Fake Trap: a armadilha revela a carta, ergue uma barreira de ilusão sobre o alvo, o atacante
 * é repelido e a barreira se estilhaça. Tudo usa só `transform` e `opacity` (compositor da GPU),
 * poucos elementos (≈ 16) numa única camada que se remove sozinha ao terminar.
 */
export type TrapFxResult = 'full' | 'reduced' | 'unavailable';

export interface FakeTrapCancel {
  /** Dono da armadilha (quem estava defendendo). */
  owner: PlayerId;
  slot: number;
  cardId: number;
  attacker: PlayerId;
  attackerSlot: number;
  target: number | 'direct';
}

/** Verdadeiro quando o ataque dos eventos foi anulado por uma armadilha: o visual normal de ataque não deve tocar. */
export function attackCanceledByTrap(events: readonly GameEvent[]): boolean {
  return events.some((event) => event.type === 'trap' && event.effect === 'cancel-attack');
}

const SHARD_COUNT = 10;
const TOTAL_MS = 1150;

let activeLayer: HTMLElement | null = null;

interface Point {
  x: number;
  y: number;
}

function centerOf(element: Element | null): { point: Point; width: number; height: number } | null {
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return { point: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }, width: rect.width, height: rect.height };
}

function cardName(cardId: number): string {
  try {
    return db.getCard(cardId).name;
  } catch {
    return 'Armadilha';
  }
}

function place(element: HTMLElement, className: string, center: Point, width: number, height: number): HTMLElement {
  element.className = className;
  element.setAttribute('aria-hidden', 'true');
  Object.assign(element.style, {
    left: `${center.x - width / 2}px`,
    top: `${center.y - height / 2}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
  return element;
}

export function playFakeTrapCancel(cancel: FakeTrapCancel): TrapFxResult {
  if (typeof document === 'undefined' || areEffectsDisabled()) return 'unavailable';

  const defender = otherPlayer(cancel.attacker);
  const slotBox = centerOf(document.querySelector(`[data-testid="${cancel.owner}-spell-${cancel.slot}"]`));
  const attackerEl = document.querySelector<HTMLElement>(`[data-testid="${cancel.attacker}-monster-${cancel.attackerSlot}"] .card-wrap`);
  const attackerBox = centerOf(attackerEl);
  const targetBox = centerOf(
    cancel.target === 'direct'
      ? document.querySelector(`[data-testid="${defender}-bar"]`)
      : document.querySelector(`[data-testid="${defender}-monster-${cancel.target}"] .card-wrap`),
  );
  if (!targetBox || typeof document.body.animate !== 'function') return 'unavailable';

  const reduced = shouldReduceMotion();
  activeLayer?.remove();
  const layer = document.createElement('div');
  layer.className = 'trap-fx-layer';
  layer.setAttribute('aria-hidden', 'true');
  activeLayer = layer;
  const animations: Animation[] = [];
  const run = (element: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions): void => {
    layer.appendChild(element);
    animations.push(element.animate(keyframes, { fill: 'both', ...options }));
  };

  const origin = slotBox?.point ?? targetBox.point;
  const cardWidth = Math.max(54, Math.min(96, slotBox?.width ?? 72));
  const cardHeight = Math.round(cardWidth * 1.46);

  // 1) A carta da armadilha se revela no próprio espaço.
  const card = place(document.createElement('div'), 'trap-fx-card', origin, cardWidth, cardHeight);
  const title = document.createElement('span');
  title.className = 'trap-fx-card-title';
  title.textContent = cardName(cancel.cardId);
  card.appendChild(title);
  const base = 'translate(0,0)';
  run(card, reduced
    ? [{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }]
    : [
      { opacity: 0, transform: `${base} scale(.55) rotateY(90deg)` },
      { opacity: 1, transform: `${base} scale(1.14) rotateY(0deg)`, offset: 0.22 },
      { opacity: 1, transform: `${base} scale(1)`, offset: 0.34 },
      { opacity: 1, transform: `${base} scale(1)`, offset: 0.74 },
      { opacity: 0, transform: `${base} translateY(-8px) scale(.92)` },
    ], { duration: reduced ? 800 : 920, easing: 'cubic-bezier(.2,.8,.25,1)' });

  // 2) A barreira de ilusão se forma sobre o alvo do ataque.
  // Limitada: no ataque direto o alvo é a barra de LP inteira, e a barreira não deve cobrir o campo todo.
  const barrierWidth = Math.min(190, Math.max(112, targetBox.width * 1.5));
  const barrier = place(document.createElement('div'), 'trap-fx-barrier', targetBox.point, barrierWidth, barrierWidth * 1.12);
  run(barrier, reduced
    ? [{ opacity: 0 }, { opacity: 0.9, offset: 0.3 }, { opacity: 0.9, offset: 0.7 }, { opacity: 0 }]
    : [
      { opacity: 0, transform: 'scale(.5)' },
      { opacity: 1, transform: 'scale(1.07)', offset: 0.24 },
      { opacity: 1, transform: 'scale(1)', offset: 0.44 },
      { opacity: 0.9, transform: 'scale(1)', offset: 0.7 },
      { opacity: 0, transform: 'scale(1.1)' },
    ], { duration: 780, delay: reduced ? 120 : 230, easing: 'cubic-bezier(.22,.9,.3,1)' });

  if (!reduced) {
    // 3) Onda de energia saindo da carta e clarão no ponto de impacto.
    const halo = place(document.createElement('div'), 'trap-fx-halo', origin, cardWidth * 2.6, cardWidth * 2.6);
    run(halo, [
      { opacity: 0.9, transform: 'scale(.25)' },
      { opacity: 0, transform: 'scale(1.5)' },
    ], { duration: 720, delay: 60, easing: 'ease-out' });

    const flash = place(document.createElement('div'), 'trap-fx-flash', targetBox.point, barrierWidth * 0.9, barrierWidth * 0.9);
    run(flash, [
      { opacity: 0, transform: 'scale(.2)' },
      { opacity: 0.95, transform: 'scale(.8)', offset: 0.3 },
      { opacity: 0, transform: 'scale(1.35)' },
    ], { duration: 460, delay: 520, easing: 'ease-out' });

    // 4) A barreira se estilhaça em cacos que se afastam do centro.
    for (let i = 0; i < SHARD_COUNT; i += 1) {
      const angle = (i * (360 / SHARD_COUNT) + (i % 3) * 9) * (Math.PI / 180);
      const distance = barrierWidth * (0.42 + (i % 4) * 0.12);
      const shard = place(document.createElement('div'), 'trap-fx-shard', targetBox.point, 9, 15);
      const spin = (i % 2 === 0 ? 1 : -1) * (160 + i * 14);
      run(shard, [
        { opacity: 0, transform: 'translate(0,0) rotate(0deg) scale(.6)' },
        { opacity: 1, transform: `translate(${Math.cos(angle) * distance * 0.35}px,${Math.sin(angle) * distance * 0.35}px) rotate(${spin * 0.3}deg) scale(1)`, offset: 0.25 },
        { opacity: 0, transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance + 14}px) rotate(${spin}deg) scale(.7)` },
      ], { duration: 640, delay: 540, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }

    // 5) O atacante avança, bate na ilusão e é repelido (soma ao transform que a carta já tem).
    if (attackerEl && attackerBox && typeof attackerEl.animate === 'function') {
      const dx = targetBox.point.x - attackerBox.point.x;
      const dy = targetBox.point.y - attackerBox.point.y;
      const push = (k: number) => `translate(${dx * k}px,${dy * k}px)`;
      animations.push(attackerEl.animate([
        { transform: push(0) },
        { transform: push(0.2), offset: 0.38 },
        { transform: push(0.2), offset: 0.46 },
        { transform: `translate(${-dx * 0.05}px,${-dy * 0.05}px) rotate(-3deg)`, offset: 0.7 },
        { transform: `translate(${dx * 0.012}px,${dy * 0.012}px) rotate(1.5deg)`, offset: 0.86 },
        { transform: push(0) },
      ], { duration: 640, delay: 200, easing: 'cubic-bezier(.3,.7,.3,1)', composite: 'add' }));
    }
  }

  document.body.appendChild(layer);
  const cleanup = () => {
    layer.remove();
    if (activeLayer === layer) activeLayer = null;
  };
  const timer = window.setTimeout(cleanup, TOTAL_MS + 900);
  void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
    window.clearTimeout(timer);
    cleanup();
  });
  return reduced ? 'reduced' : 'full';
}
