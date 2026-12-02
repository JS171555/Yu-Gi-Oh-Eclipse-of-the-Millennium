interface FusionSource {
  clone: HTMLElement;
  left: number;
  top: number;
  width: number;
  height: number;
  isFieldMaterial: boolean;
}

type FusionOwner = 'player' | 'opponent';

/** Captura os materiais visíveis antes que o estado remova as cartas do DOM. */
export function captureFusionSources(handIndices: readonly number[], fieldSlot?: number): FusionSource[] {
  if (typeof document === 'undefined') return [];
  const selectors = [
    ...(fieldSlot === undefined
      ? []
      : [{ selector: `[data-testid="player-monster-${fieldSlot}"] .card-wrap`, isFieldMaterial: true }]),
    ...handIndices.map((index) => ({ selector: `[data-testid="hand-card-${index}"] .card-wrap`, isFieldMaterial: false })),
  ];
  const sources: FusionSource[] = [];
  for (const { selector, isFieldMaterial } of selectors) {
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
    });
  }
  return sources;
}

function afterPaint(action: () => void): void {
  requestAnimationFrame(() => requestAnimationFrame(action));
}

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function centerOf(sources: readonly FusionSource[]): { x: number; y: number } {
  if (sources.length === 0) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  const x = sources.reduce((sum, source) => sum + source.left + source.width / 2, 0) / sources.length;
  const y = sources.reduce((sum, source) => sum + source.top + source.height / 2, 0) / sources.length;
  return { x, y };
}

function showVortex(x: number, y: number, size: number): void {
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

function showFusionBurst(x: number, y: number, cardWidth: number): void {
  const size = Math.min(176, Math.max(82, cardWidth * 1.75));
  const burst = document.createElement('div');
  burst.className = 'fusion-starburst';
  burst.setAttribute('aria-hidden', 'true');
  Object.assign(burst.style, {
    left: `${x - size / 2}px`,
    top: `${y - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
  });
  burst.addEventListener('animationend', () => burst.remove(), { once: true });
  document.body.appendChild(burst);
  window.setTimeout(() => burst.remove(), 420);

  // Pequenos pixels luminosos descem como nos resultados de fusão que incluem partículas.
  for (let index = 0; index < 6; index += 1) {
    const sparkle = document.createElement('span');
    sparkle.className = 'fusion-sparkle';
    sparkle.setAttribute('aria-hidden', 'true');
    const startX = x + (index - 2.5) * Math.min(8, cardWidth * 0.09);
    const startY = y - size * 0.12;
    const drift = (index - 2.5) * 8;
    Object.assign(sparkle.style, {
      left: `${startX}px`,
      top: `${startY}px`,
      width: `${index % 2 === 0 ? 3 : 2}px`,
      height: `${index % 2 === 0 ? 3 : 2}px`,
    });
    document.body.appendChild(sparkle);
    const animation = sparkle.animate(
      [
        { transform: 'translate(-50%, -50%) scale(.2)', opacity: 0 },
        { transform: `translate(${drift}px, 20px) scale(1)`, opacity: 0.95, offset: 0.22 },
        { transform: `translate(${drift * 1.45}px, 68px) scale(.55)`, opacity: 0 },
      ],
      { duration: 470, delay: index * 28, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'forwards' },
    );
    animation.onfinish = () => sparkle.remove();
    animation.oncancel = () => sparkle.remove();
  }
}

function targetRect(owner: FusionOwner, resultSlot: number): DOMRect | null {
  const target = document.querySelector<HTMLElement>(`[data-testid="${owner}-monster-${resultSlot}"] .card-wrap`);
  const rect = target?.getBoundingClientRect();
  return rect && rect.width && rect.height ? rect : null;
}

/** Flash de impacto usado também quando o oponente funde cartas ocultas na mão. */
export function playFusionArrival(owner: FusionOwner, resultSlot: number): void {
  if (typeof window === 'undefined') return;
  afterPaint(() => {
    if (reducedMotion()) return;
    const rect = targetRect(owner, resultSlot);
    if (!rect) return;
    showFusionBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width);
  });
}

function animateConvergence(sources: readonly FusionSource[], x: number, y: number): void {
  sources.forEach((source, index) => {
    const clone = source.clone;
    clone.classList.add('fusion-material-converge');
    document.body.appendChild(clone);
    const dx = x - source.left - source.width / 2;
    const dy = y - source.top - source.height / 2;
    const staysAtTarget = source.isFieldMaterial && Math.hypot(dx, dy) < 2;
    const frames = staysAtTarget
      ? [
          { transform: 'translate3d(0,0,0) scale(1)', opacity: 1, filter: 'brightness(1)' },
          { transform: 'translate3d(0,-7px,0) scale(1.025)', opacity: 1, filter: 'brightness(1.25)', offset: 0.62 },
          { transform: 'translate3d(0,-2px,0) scale(.96)', opacity: 0, filter: 'brightness(2.2)' },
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
    window.setTimeout(() => showFusionBurst(x, y, rect.width), 330);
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
