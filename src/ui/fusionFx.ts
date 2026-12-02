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

function showFusionBurst(x: number, y: number, cardWidth: number, compact = false, anchor?: HTMLElement): void {
  const mobile = mobileLayout();
  const sizeScale = compact ? 1.75 : 2.2;
  const minSize = mobile ? (compact ? 72 : 80) : compact ? 100 : 120;
  const maxSize = mobile ? (compact ? 132 : 150) : compact ? 176 : 230;
  const desiredSize = Math.min(maxSize, Math.max(minSize, cardWidth * sizeScale));
  const size = Math.max(72, Math.min(desiredSize, window.innerWidth - 24, window.innerHeight - 24));
  const centerMargin = size / 2 + 12;
  const centerX = mobile ? x : Math.max(centerMargin, Math.min(window.innerWidth - centerMargin, x));
  const centerY = mobile ? y : Math.max(centerMargin, Math.min(window.innerHeight - centerMargin, y));
  const burst = document.createElement('div');
  burst.className = compact ? 'fusion-starburst fusion-starburst--opponent' : 'fusion-starburst';
  burst.setAttribute('aria-hidden', 'true');
  Object.assign(burst.style, {
    position: anchor ? 'absolute' : 'fixed',
    left: anchor ? '50%' : `${centerX - size / 2}px`,
    top: anchor ? '50%' : `${centerY - size / 2}px`,
    transform: anchor ? 'translate(-50%, -50%)' : '',
    width: `${size}px`,
    height: `${size}px`,
  });

  const ringClasses = compact
    ? ['fusion-orbit-ring--outer', 'fusion-orbit-ring--middle']
    : ['fusion-orbit-ring--outer', 'fusion-orbit-ring--middle', 'fusion-orbit-ring--inner'];
  for (const ringClass of ringClasses) {
    const ring = document.createElement('span');
    ring.className = `fusion-orbit-ring ${ringClass}`;
    burst.appendChild(ring);
  }

  const svgNamespace = 'http://www.w3.org/2000/svg';
  const star = document.createElementNS(svgNamespace, 'svg');
  star.setAttribute('viewBox', '0 0 100 100');
  star.setAttribute('class', 'fusion-center-star');
  const starShape = document.createElementNS(svgNamespace, 'polygon');
  const starPoints = Array.from({ length: 16 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 8;
    const radius = index % 2 === 0 ? 46 : 18;
    return `${(50 + Math.cos(angle) * radius).toFixed(2)},${(50 + Math.sin(angle) * radius).toFixed(2)}`;
  }).join(' ');
  starShape.setAttribute('points', starPoints);
  starShape.setAttribute('fill', '#ffe49a');
  starShape.setAttribute('stroke', '#fffbed');
  starShape.setAttribute('stroke-width', '2.5');
  star.appendChild(starShape);
  burst.appendChild(star);

  const sparkleCount = compact ? 4 : 12;
  for (let index = 0; index < sparkleCount; index += 1) {
    const sparkle = document.createElement('span');
    sparkle.className = 'fusion-sparkle';
    sparkle.setAttribute('aria-hidden', 'true');
    sparkle.style.setProperty('--sparkle-angle', `${(index * 360) / sparkleCount}deg`);
    sparkle.style.setProperty('--sparkle-distance', `${size * 0.34}px`);
    sparkle.style.setProperty('--sparkle-distance-end', `${size * 0.49}px`);
    sparkle.style.setProperty('--sparkle-delay', `${(index % 4) * 24}ms`);
    burst.appendChild(sparkle);
  }

  burst.addEventListener('animationend', (event) => {
    if (event.target === burst && (event as AnimationEvent).animationName === 'fusionBurstLife') burst.remove();
  });
  (anchor ?? document.body).appendChild(burst);
  window.setTimeout(() => burst.remove(), compact ? 940 : 1250);
}

function targetElement(owner: FusionOwner, resultSlot: number): HTMLElement | null {
  const slot = document.querySelector<HTMLElement>(`[data-testid="${owner}-monster-${resultSlot}"]`);
  return mobileLayout() ? slot?.querySelector<HTMLElement>('.card-wrap') ?? slot : slot;
}

function targetRect(owner: FusionOwner, resultSlot: number): DOMRect | null {
  const target = targetElement(owner, resultSlot);
  const rect = target?.getBoundingClientRect();
  return rect && rect.width && rect.height ? rect : null;
}

/** Flash de impacto usado também quando o oponente funde cartas ocultas na mão. */
export function playFusionArrival(owner: FusionOwner, resultSlot: number): void {
  if (typeof window === 'undefined') return;
  try {
    afterPaint(() => {
      try {
        if (reducedMotion()) return;
        const target = targetElement(owner, resultSlot);
        const rect = target?.getBoundingClientRect();
        if (!rect || !rect.width || !rect.height) return;
        const anchor = owner === 'opponent' && mobileLayout() ? target ?? undefined : undefined;
        showFusionBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, rect.width, owner === 'opponent', anchor);
      } catch {
        // O efeito de chegada é cosmético e não pode afetar a execução do duelo.
      }
    });
  } catch {
    // Falha na agenda visual não deve interromper o fluxo do jogo.
  }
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
