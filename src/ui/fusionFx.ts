import { somFusao } from './duelSfx';
import { areEffectsDisabled, shouldReduceMotion } from '../store/settingsStore';

export interface FusionSource {
  clone: HTMLElement;
  left: number;
  top: number;
  width: number;
  height: number;
  isFieldMaterial: boolean;
  handIndex?: number;
  cardIds: readonly number[];
}

type FusionOwner = 'player' | 'opponent';

/** Captura os materiais visíveis antes que o estado remova as cartas do DOM. */
export function captureFusionSources(
  handIndices: readonly number[],
  fieldSlot?: number,
  cardSources: { handCardIds?: readonly (number | undefined)[]; fieldCardIds?: readonly number[] } = {},
): FusionSource[] {
  if (typeof document === 'undefined') return [];
  const selectors: { selector: string; isFieldMaterial: boolean; handIndex?: number; cardIds: readonly number[] }[] = [];
  if (fieldSlot !== undefined) {
    selectors.push({
      selector: `[data-testid="player-monster-${fieldSlot}"] .card-wrap`,
      isFieldMaterial: true,
      cardIds: cardSources.fieldCardIds ?? [],
    });
  }
  handIndices.forEach((index, order) => {
    const cardId = cardSources.handCardIds?.[order];
    selectors.push({
      selector: `[data-testid="hand-card-${index}"] .card-wrap`,
      isFieldMaterial: false,
      handIndex: index,
      cardIds: cardId === undefined ? [] : [cardId],
    });
  });
  const sources: FusionSource[] = [];
  for (const { selector, isFieldMaterial, handIndex, cardIds } of selectors) {
    const element = document.querySelector<HTMLElement>(selector);
    if (!element) continue;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const clone = element.cloneNode(true) as HTMLElement;
    clone.classList.add('fusion-material-flight');
    clone.setAttribute('aria-hidden', 'true');
    Object.assign(clone.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: '0',
      zIndex: '2147483001',
      pointerEvents: 'none',
    });
    sources.push({
      clone,
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
      isFieldMaterial,
      handIndex,
      cardIds,
    });
  }
  return sources;
}

function afterPaint(action: () => void): void {
  requestAnimationFrame(() => requestAnimationFrame(action));
}

function reducedMotion(): boolean {
  return shouldReduceMotion();
}

function mobileLayout(): boolean {
  return window.matchMedia?.('(max-width: 767px)').matches ?? false;
}

function centerOf(sources: readonly FusionSource[]): { x: number; y: number } {
  if (sources.length === 0) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const x = sources.reduce((sum, source) => sum + source.left + source.width / 2, 0) / sources.length;
  const y = sources.reduce((sum, source) => sum + source.top + source.height / 2, 0) / sources.length;
  return { x, y };
}

function showVortex(x: number, y: number, size: number): void {
  if (areEffectsDisabled()) return;
  const vortex = document.createElement('div');
  vortex.className = 'fusion-vortex is-failed';
  vortex.setAttribute('aria-hidden', 'true');
  Object.assign(vortex.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
  document.body.appendChild(vortex);
  const animation = vortex.animate(
    [
      { transform: 'translate(-50%, -50%) scale(.12) rotate(0deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.08) rotate(150deg)', opacity: 0.9, offset: 0.45 },
      { transform: 'translate(-50%, -50%) scale(.05) rotate(310deg)', opacity: 0 },
    ],
    { duration: 560, easing: 'cubic-bezier(.18,.72,.22,1)', fill: 'forwards' },
  );
  animation.onfinish = () => vortex.remove();
  animation.oncancel = () => vortex.remove();
}

function showFusionBurst(x: number, y: number, cardWidth: number, compact = false, anchor?: HTMLElement, followFusionPreview = false): void {
  somFusao.tocar();
  if (areEffectsDisabled()) return;
  const mobile = mobileLayout();
  const sizeScale = compact ? 1.75 : 2.2;
  const minSize = mobile ? (compact ? 72 : 80) : compact ? 100 : 120;
  const maxSize = mobile ? (compact ? 132 : 150) : compact ? 176 : 230;
  const desiredSize = Math.min(maxSize, Math.max(minSize, cardWidth * sizeScale));
  const size = Math.max(72, Math.min(desiredSize, window.innerWidth - 24, window.innerHeight - 24));
  const centerX = x;
  const centerY = y;
  const burst = document.createElement('div');
  burst.className = compact ? 'fusion-light-burst fusion-light-burst--opponent' : 'fusion-light-burst';
  burst.setAttribute('aria-hidden', 'true');
  Object.assign(burst.style, {
    position: anchor ? 'absolute' : 'fixed',
    left: anchor ? '50%' : `${centerX}px`,
    top: anchor ? '50%' : `${centerY}px`,
    transform: 'translate(-50%, -50%)',
    width: `${size}px`,
    height: `${size}px`,
  });

  for (const waveClass of ['fusion-energy-wave--outer', 'fusion-energy-wave--inner']) {
    const wave = document.createElement('span');
    wave.className = `fusion-energy-wave ${waveClass}`;
    wave.setAttribute('aria-hidden', 'true');
    burst.appendChild(wave);
  }

  const ringClasses = compact
    ? ['fusion-orbit-ring--outer', 'fusion-orbit-ring--middle']
    : ['fusion-orbit-ring--outer', 'fusion-orbit-ring--middle', 'fusion-orbit-ring--inner'];
  for (const ringClass of ringClasses) {
    const ring = document.createElement('span');
    ring.className = `fusion-orbit-ring ${ringClass}`;
    burst.appendChild(ring);
  }

  const lightCore = document.createElement('span');
  lightCore.className = 'fusion-light-core';
  lightCore.setAttribute('aria-hidden', 'true');
  burst.appendChild(lightCore);

  burst.addEventListener('animationend', (event) => {
    if (event.target === burst && (event as AnimationEvent).animationName === 'fusionBurstLife') burst.remove();
  });
  (anchor ?? document.body).appendChild(burst);
  if (followFusionPreview) {
    const followTarget = () => {
      if (!burst.isConnected) return;
      const preview = document.querySelector<HTMLElement>('.card-preview-overlay.is-fusion-result-preview');
      const field = document.querySelector<HTMLElement>('.duel-board-surface');
      const rect = (preview ?? field)?.getBoundingClientRect();
      if (rect && rect.width && rect.height) {
        burst.style.left = `${rect.left + rect.width / 2}px`;
        burst.style.top = `${rect.top + rect.height / 2}px`;
      }
      window.requestAnimationFrame(followTarget);
    };
    window.requestAnimationFrame(followTarget);
  }
  window.setTimeout(() => burst.remove(), compact ? 940 : 1250);
}

function targetElement(owner: FusionOwner, resultSlot: number): HTMLElement | null {
  const slot = document.querySelector<HTMLElement>(`[data-testid="${owner}-monster-${resultSlot}"]`);
  return slot?.querySelector<HTMLElement>('.card-wrap') ?? slot;
}

function targetRect(owner: FusionOwner, resultSlot: number): DOMRect | null {
  const target = targetElement(owner, resultSlot);
  const rect = target?.getBoundingClientRect();
  return rect && rect.width && rect.height ? rect : null;
}

/** Flash de impacto usado também quando o oponente funde cartas ocultas na mão. */
export function playFusionArrival(owner: FusionOwner, resultSlot: number): void {
  if (typeof window === 'undefined' || areEffectsDisabled()) return;
  try {
    afterPaint(() => {
      try {
        if (reducedMotion()) return;
        const target = targetElement(owner, resultSlot);
        const rect = target?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        showFusionBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width, owner === 'opponent', target ?? undefined);
      } catch {
        // O efeito de chegada é cosmético e não pode afetar a execução do duelo.
      }
    });
  } catch {
    // Falha na agenda visual não deve interromper o fluxo do jogo.
  }
}

function animateConvergence(sources: readonly FusionSource[], x: number, y: number, targetWidth?: number): void {
  sources.forEach((source, index) => {
    const clone = source.clone;
    clone.classList.add('fusion-material-converge');
    document.body.appendChild(clone);
    const dx = x - source.left - source.width / 2;
    const dy = y - source.top - source.height / 2;
    const staysAtTarget = source.isFieldMaterial && Math.hypot(dx, dy) < 2;
    const targetScale = targetWidth && source.width > 0 ? targetWidth / source.width : 1.015;
    const frames = staysAtTarget
      ? [
          { transform: 'translate3d(0,0,0) scale(1)', opacity: 1, filter: 'brightness(1)' },
          { transform: 'translate3d(0,-7px,0) scale(1.025)', opacity: 1, filter: 'brightness(1.25)', offset: 0.62 },
          { transform: 'translate3d(0,-2px,0) scale(.96)', opacity: 0, filter: 'brightness(2.2)' },
        ]
      : targetWidth
        ? [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(${dx * 0.18}px,${dy * 0.18 - 10}px,0) scale(${1 + (targetScale - 1) * 0.42}) rotate(-4deg)`, opacity: 1, filter: 'brightness(1.18)', offset: 0.24 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(${targetScale}) rotate(0deg)`, opacity: 1, filter: 'brightness(1.65)', offset: 0.78 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(${targetScale * 1.04}) rotate(0deg)`, opacity: 0, filter: 'brightness(2.3)' },
          ]
        : [
          { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
          { transform: `translate3d(${dx * 0.18}px,${dy * 0.18 - 10}px,0) scale(1.025) rotate(-4deg)`, opacity: 1, filter: 'brightness(1.18)', offset: 0.24 },
          { transform: `translate3d(${dx}px,${dy}px,0) scale(1.015) rotate(0deg)`, opacity: 1, filter: 'brightness(1.45)', offset: 0.78 },
          { transform: `translate3d(${dx}px,${dy}px,0) scale(.86) rotate(0deg)`, opacity: 0, filter: 'brightness(2.1)' },
        ];
    const animation = clone.animate(frames, {
      duration: 560,
      delay: index * 28,
      easing: 'cubic-bezier(.2,.72,.25,1)',
      fill: 'forwards',
    });
    animation.onfinish = () => clone.remove();
    animation.oncancel = () => clone.remove();
  });
}

/** Aproxima os materiais ao resultado, dispara o clarão e deixa a carta revelar-se no campo. */
export function playFusionSequence(sources: readonly FusionSource[], resultSlot: number): void {
  if (typeof window === 'undefined') return;
  afterPaint(() => {
    if (reducedMotion()) return;
    const rect = targetRect('player', resultSlot);
    if (!rect) return;
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    animateConvergence(sources, x, y);
    window.setTimeout(() => {
      const target = targetElement('player', resultSlot);
      const currentRect = target?.getBoundingClientRect();
      if (!target || !currentRect || !currentRect.width || !currentRect.height) return;
      showFusionBurst(
        currentRect.left + currentRect.width / 2,
        currentRect.top + currentRect.height / 2,
        currentRect.width,
        false,
        target,
      );
    }, 330);
  });
}

/** Une os materiais no centro do tabuleiro e abre espaço para uma prévia do resultado. */
export function playFusionPreviewSequence(
  handIndices: readonly number[],
  onComplete: () => void,
  discardedHandIndices: readonly number[] = [],
  fieldSlot?: number,
): void {
  const sources = captureFusionSources(handIndices, fieldSlot);
  let completed = false;
  const complete = () => {
    if (completed) return;
    completed = true;
    onComplete();
  };
  if (typeof window === 'undefined') {
    complete();
    return;
  }
  if (reducedMotion()) {
    window.setTimeout(complete, 0);
    return;
  }
  const discardedSet = new Set(discardedHandIndices);
  const discardedSources = sources.filter((source) => source.isFieldMaterial
    || (source.handIndex !== undefined && discardedSet.has(source.handIndex)));
  const fusionSources = sources.filter((source) => !discardedSources.includes(source));
  // Mantém os materiais abaixo do clarão (z-index 2147483002), como na fusão padrão.
  fusionSources.forEach((source) => document.body.appendChild(source.clone));
  playFusionDiscard(discardedSources);

  afterPaint(() => {
    try {
      if (reducedMotion()) {
        fusionSources.forEach((source) => source.clone.remove());
        complete();
        return;
      }
      const field = document.querySelector<HTMLElement>('.duel-board-surface');
      const rect = field?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
      const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
      const bounds = rect ?? { width: window.innerWidth, height: window.innerHeight };
      const previewCardWidth = Math.max(
        64,
        Math.min(148, window.innerWidth * 0.34, bounds.width * 0.4, bounds.height * 0.62 * 59 / 86),
      );
      animateConvergence(fusionSources, x, y, previewCardWidth);
      window.setTimeout(() => showFusionBurst(x, y, previewCardWidth, false, undefined, true), 300);
      window.setTimeout(complete, 640);
    } catch {
      fusionSources.forEach((source) => source.clone.remove());
      complete();
    }
  });
}

/** Anima os materiais de uma fusão inválida para um núcleo que colapsa, acompanhando o descarte. */
export function playFusionDiscard(sources: readonly FusionSource[]): void {
  if (typeof window === 'undefined' || !sources.length) return;
  afterPaint(() => {
    if (reducedMotion()) return;
    const center = centerOf(sources);
    const size = Math.min(230, Math.max(100, Math.min(window.innerWidth, window.innerHeight) * 0.24));
    showVortex(center.x, center.y, size);
    sources.forEach((source, index) => {
      const clone = source.clone;
      document.body.appendChild(clone);
      const dx = center.x - source.left - source.width / 2;
      const dy = center.y - source.top - source.height / 2;
      const animation = clone.animate(
        [
          { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
          { transform: `translate3d(${dx * 0.48}px,${dy * 0.48}px,0) scale(.86) rotate(9deg)`, opacity: 1, filter: 'brightness(1.45) sepia(.4)', offset: 0.45 },
          { transform: `translate3d(${dx}px,${dy}px,0) scale(.18) rotate(34deg)`, opacity: 0, filter: 'brightness(1.9) sepia(.8)' },
        ],
        { duration: 540, delay: index * 45, easing: 'cubic-bezier(.18,.72,.22,1)', fill: 'forwards' },
      );
      animation.onfinish = () => clone.remove();
      animation.oncancel = () => clone.remove();
    });
  });
}
