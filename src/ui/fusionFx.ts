interface FusionSource {
  clone: HTMLElement;
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Captura apenas os cartões visíveis do jogador antes que o estado remova os materiais do DOM. */
export function captureFusionSources(handIndices: readonly number[], fieldSlot?: number): FusionSource[] {
  if (typeof document === 'undefined') return [];
  const selectors = [
    ...handIndices.map((index) => `[data-testid="hand-card-${index}"] .card-wrap`),
    ...(fieldSlot === undefined ? [] : [`[data-testid="player-monster-${fieldSlot}"] .card-wrap`]),
  ];
  const sources: FusionSource[] = [];
  for (const selector of selectors) {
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
    sources.push({ clone, left: rect.left, top: rect.top, width: rect.width, height: rect.height });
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

function addSigilMarks(vortex: HTMLElement, size: number): void {
  for (let index = 0; index < 8; index++) {
    const angle = (Math.PI * 2 * index) / 8;
    const mark = document.createElement('i');
    mark.className = 'fusion-vortex__mark';
    mark.setAttribute('aria-hidden', 'true');
    Object.assign(mark.style, {
      left: `calc(50% + ${Math.cos(angle) * size * 0.38}px)`,
      top: `calc(50% + ${Math.sin(angle) * size * 0.38}px)`,
      transform: `translate(-50%, -50%) rotate(${(angle * 180) / Math.PI + 90}deg)`,
    });
    vortex.appendChild(mark);
  }
}

function releaseFusionMotes(x: number, y: number, size: number, delay: number): void {
  const count = 14;
  for (let index = 0; index < count; index++) {
    const angle = (Math.PI * 2 * index) / count + (index % 2) * 0.09;
    const distance = size * (0.18 + (index % 4) * 0.045);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance * 0.82;
    const mote = document.createElement('span');
    mote.className = `fusion-particle fusion-particle--${index % 3}`;
    mote.setAttribute('aria-hidden', 'true');
    Object.assign(mote.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${index % 4 === 0 ? 3 : 2}px`,
      height: `${index % 4 === 0 ? 3 : 2}px`,
      marginLeft: `${index % 4 === 0 ? -1.5 : -1}px`,
      marginTop: `${index % 4 === 0 ? -1.5 : -1}px`,
    });
    document.body.appendChild(mote);
    const animation = mote.animate(
      [
        { transform: 'translate3d(0,0,0) scale(.3)', opacity: 0 },
        { transform: `translate3d(${dx * 0.3}px,${dy * 0.3}px,0) scale(1)`, opacity: 0.78, offset: 0.24 },
        { transform: `translate3d(${dx}px,${dy}px,0) scale(.35)`, opacity: 0 },
      ],
      { duration: 470 + (index % 3) * 55, delay: delay + (index % 4) * 16, easing: 'cubic-bezier(.18,.68,.22,1)', fill: 'forwards' },
    );
    animation.onfinish = () => mote.remove();
    animation.oncancel = () => mote.remove();
  }
}

function showVortex(x: number, y: number, size: number, failed: boolean, stagger: number): void {
  const seal = document.createElement('div');
  seal.className = `fusion-vortex${failed ? ' is-failed' : ''}`;
  seal.setAttribute('aria-hidden', 'true');
  Object.assign(seal.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });

  if (!failed) {
    const outerRing = document.createElement('span');
    outerRing.className = 'fusion-vortex__ring';
    const innerRing = document.createElement('span');
    innerRing.className = 'fusion-vortex__ring fusion-vortex__ring--inner';
    const diamond = document.createElement('span');
    diamond.className = 'fusion-vortex__diamond';
    const core = document.createElement('span');
    core.className = 'fusion-vortex__core';
    seal.append(outerRing, innerRing, diamond, core);
    addSigilMarks(seal, size);
    releaseFusionMotes(x, y, size, 650 + stagger);
  }

  document.body.appendChild(seal);
  const animation = seal.animate(
    failed
      ? [
          { transform: 'translate(-50%, -50%) scale(.34) rotate(-12deg)', opacity: 0 },
          { transform: 'translate(-50%, -50%) scale(.94) rotate(4deg)', opacity: 0.78, offset: 0.42 },
          { transform: 'translate(-50%, -50%) scale(.62) rotate(11deg)', opacity: 0 },
        ]
      : [
          { transform: 'translate(-50%, -50%) scale(.58) rotate(-18deg)', opacity: 0 },
          { transform: 'translate(-50%, -50%) scale(.91) rotate(3deg)', opacity: 0.88, offset: 0.2 },
          { transform: 'translate(-50%, -50%) scale(1.02) rotate(0deg)', opacity: 0.82, offset: 0.48 },
          { transform: 'translate(-50%, -50%) scale(.96) rotate(-5deg)', opacity: 0.7, offset: 0.7 },
          { transform: 'translate(-50%, -50%) scale(1.06) rotate(9deg)', opacity: 0.34, offset: 0.86 },
          { transform: 'translate(-50%, -50%) scale(.82) rotate(15deg)', opacity: 0 },
        ],
    {
      duration: failed ? 620 : 1540 + stagger,
      easing: 'cubic-bezier(.18,.72,.22,1)',
      fill: 'forwards',
    },
  );
  animation.onfinish = () => seal.remove();
  animation.oncancel = () => seal.remove();
}

function revealFusionResult(target: HTMLElement, delay: number): void {
  const rect = target.getBoundingClientRect();
  if (rect.width && rect.height) {
    const frame = document.createElement('span');
    frame.className = 'fusion-result-ring';
    frame.setAttribute('aria-hidden', 'true');
    Object.assign(frame.style, {
      left: `${rect.left + rect.width / 2}px`,
      top: `${rect.top + rect.height / 2}px`,
      width: `${rect.width + 16}px`,
      height: `${rect.height + 16}px`,
    });
    document.body.appendChild(frame);
    const frameAnimation = frame.animate(
      [
        { transform: 'translate(-50%, -50%) scale(.96)', opacity: 0 },
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.64, offset: 0.3 },
        { transform: 'translate(-50%, -50%) scale(1.045)', opacity: 0 },
      ],
      { duration: 560, delay, easing: 'cubic-bezier(.18,.7,.22,1)', fill: 'forwards' },
    );
    frameAnimation.onfinish = () => frame.remove();
    frameAnimation.oncancel = () => frame.remove();
  }

  const glowAnimation = target.animate(
    [
      { filter: 'none' },
      { filter: 'brightness(1.08) drop-shadow(0 0 9px rgba(226, 199, 139, .56))', offset: 0.4 },
      { filter: 'brightness(1.025) drop-shadow(0 0 3px rgba(152, 171, 185, .28))', offset: 0.74 },
      { filter: 'none' },
    ],
    { duration: 650, delay, easing: 'cubic-bezier(.18,.7,.22,1)', fill: 'both' },
  );
  glowAnimation.onfinish = () => glowAnimation.cancel();
}

function animateSources(sources: readonly FusionSource[], x: number, y: number, failed: boolean): void {
  if (!sources.length || reducedMotion()) return;
  const viewport = Math.min(window.innerWidth, window.innerHeight);
  const size = Math.max(92, Math.min(176, viewport * 0.23));
  const stagger = failed ? 0 : Math.min((sources.length - 1) * 64, 256);
  showVortex(x, y, size, failed, stagger);

  sources.forEach((source, index) => {
    const clone = source.clone;
    document.body.appendChild(clone);
    const dx = x - source.left - source.width / 2;
    const dy = y - source.top - source.height / 2;
    const direction = index % 2 === 0 ? -1 : 1;
    const arc = failed ? 0 : direction * Math.min(30, source.width * 0.2);
    const lift = Math.min(20, Math.max(9, source.height * 0.12));
    const duration = failed ? 560 : 1120;
    const animation = clone.animate(
      failed
        ? [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(${dx * 0.48}px,${dy * 0.48}px,0) scale(.88) rotate(7deg)`, opacity: 0.92, filter: 'brightness(1.22) sepia(.18)', offset: 0.46 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.22) rotate(24deg)`, opacity: 0, filter: 'brightness(1.42) sepia(.32)' },
          ]
        : [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(${dx * 0.16 - arc}px,${dy * 0.16 - lift}px,0) scale(1.045) rotate(${direction * 4}deg)`, opacity: 1, filter: 'brightness(1.08) saturate(1.04)', offset: 0.18 },
            { transform: `translate3d(${dx * 0.48 + arc}px,${dy * 0.48 - lift * 0.38}px,0) scale(1.015) rotate(${direction * 14}deg)`, opacity: 1, filter: 'brightness(1.17) saturate(1.08)', offset: 0.5 },
            { transform: `translate3d(${dx * 0.82 - arc * 0.24}px,${dy * 0.82 - 2}px,0) scale(.76) rotate(${direction * 29}deg)`, opacity: 0.92, filter: 'brightness(1.24) saturate(1.12)', offset: 0.8 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.14) rotate(${direction * 48}deg)`, opacity: 0, filter: 'brightness(1.38) saturate(1.16)' },
          ],
      { duration, delay: index * 64, easing: 'cubic-bezier(.2,.72,.16,1)', fill: 'forwards' },
    );
    animation.onfinish = () => clone.remove();
    animation.oncancel = () => clone.remove();
  });
}

/** Faz os materiais convergirem para o slot de resultado depois da atualização React. */
export function playFusionSequence(sources: readonly FusionSource[], resultSlot: number): void {
  if (typeof window === 'undefined' || !sources.length) return;
  afterPaint(() => {
    if (reducedMotion()) return;
    const target = document.querySelector<HTMLElement>(`[data-testid="player-monster-${resultSlot}"] .card-wrap`);
    const rect = target?.getBoundingClientRect();
    const center = rect && rect.width && rect.height
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    animateSources(sources, center.x, center.y, false);
    if (target) revealFusionResult(target, 980 + Math.min((sources.length - 1) * 64, 256));
  });
}

/** Anima os materiais para um núcleo que colapsa, acompanhando o envio ao cemitério. */
export function playFusionDiscard(sources: readonly FusionSource[]): void {
  if (typeof window === 'undefined' || !sources.length) return;
  afterPaint(() => {
    if (reducedMotion()) return;
    const center = centerOf(sources);
    animateSources(sources, center.x, center.y, true);
  });
}
