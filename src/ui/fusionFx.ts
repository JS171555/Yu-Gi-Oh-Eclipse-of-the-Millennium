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

function burstFusionParticles(x: number, y: number, size: number): void {
  const count = 24;
  for (let index = 0; index < count; index++) {
    const angle = (Math.PI * 2 * index) / count;
    const distance = size * (0.48 + (index % 5) * 0.085);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance * 0.72 - size * (0.08 + (index % 3) * 0.025);
    const particle = document.createElement('span');
    particle.className = `fusion-particle fusion-particle--${index % 3}`;
    particle.setAttribute('aria-hidden', 'true');
    Object.assign(particle.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${2 + (index % 3)}px`,
      height: `${2 + (index % 3)}px`,
      marginLeft: `${-1 - (index % 3) / 2}px`,
      marginTop: `${-1 - (index % 3) / 2}px`,
    });
    document.body.appendChild(particle);
    const animation = particle.animate(
      [
        { transform: 'translate3d(0,0,0) scale(.15) rotate(0deg)', opacity: 0 },
        { transform: `translate3d(${dx * 0.16}px,${dy * 0.16}px,0) scale(1.25) rotate(55deg)`, opacity: 1, offset: 0.16 },
        { transform: `translate3d(${dx}px,${dy}px,0) scale(.08) rotate(${170 + index * 13}deg)`, opacity: 0 },
      ],
      { duration: 760 + (index % 4) * 90, delay: (index % 6) * 12, easing: 'cubic-bezier(.16,.72,.18,1)', fill: 'forwards' },
    );
    animation.onfinish = () => particle.remove();
    animation.oncancel = () => particle.remove();
  }
}

function showVortex(x: number, y: number, size: number, failed: boolean): void {
  const vortex = document.createElement('div');
  vortex.className = `fusion-vortex${failed ? ' is-failed' : ''}`;
  vortex.setAttribute('aria-hidden', 'true');
  Object.assign(vortex.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
  if (!failed) {
    const outerRing = document.createElement('span');
    outerRing.className = 'fusion-vortex__ring';
    const innerRing = document.createElement('span');
    innerRing.className = 'fusion-vortex__ring fusion-vortex__ring--inner';
    const core = document.createElement('span');
    core.className = 'fusion-vortex__core';
    vortex.append(outerRing, innerRing, core);
    burstFusionParticles(x, y, size);
  }
  document.body.appendChild(vortex);
  const animation = vortex.animate(
    failed
      ? [
          { transform: 'translate(-50%, -50%) scale(.12) rotate(0deg)', opacity: 0 },
          { transform: 'translate(-50%, -50%) scale(1.08) rotate(150deg)', opacity: 0.9, offset: 0.45 },
          { transform: 'translate(-50%, -50%) scale(.05) rotate(310deg)', opacity: 0 },
        ]
        : [
          { transform: 'translate(-50%, -50%) scale(.08) rotate(-115deg)', opacity: 0 },
          { transform: 'translate(-50%, -50%) scale(.74) rotate(42deg)', opacity: 0.82, offset: 0.22 },
          { transform: 'translate(-50%, -50%) scale(1.16) rotate(205deg)', opacity: 1, offset: 0.48 },
          { transform: 'translate(-50%, -50%) scale(.94) rotate(355deg)', opacity: 0.94, offset: 0.72 },
          { transform: 'translate(-50%, -50%) scale(1.38) rotate(535deg)', opacity: 0 },
        ],
    { duration: failed ? 560 : 1380, easing: 'cubic-bezier(.18,.72,.22,1)', fill: 'forwards' },
  );
  animation.onfinish = () => vortex.remove();
  animation.oncancel = () => vortex.remove();
}

function animateSources(sources: readonly FusionSource[], x: number, y: number, failed: boolean): void {
  if (!sources.length || reducedMotion()) return;
  const size = Math.min(230, Math.max(100, Math.min(window.innerWidth, window.innerHeight) * 0.24));
  showVortex(x, y, size, failed);
  sources.forEach((source, index) => {
    const clone = source.clone;
    document.body.appendChild(clone);
    const dx = x - source.left - source.width / 2;
    const dy = y - source.top - source.height / 2;
    const direction = index % 2 === 0 ? -1 : 1;
    const orbit = failed ? 0 : direction * Math.min(44, source.width * 0.28);
    const duration = failed ? 540 : 1080;
    const animation = clone.animate(
      failed
        ? [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(${dx * 0.48}px,${dy * 0.48}px,0) scale(.86) rotate(9deg)`, opacity: 1, filter: 'brightness(1.45) sepia(.4)', offset: 0.45 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.18) rotate(34deg)`, opacity: 0, filter: 'brightness(1.9) sepia(.8)' },
          ]
        : [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(${dx * 0.16 - orbit}px,${dy * 0.16 - orbit * 0.22}px,0) scale(1.12) rotate(${direction * 8}deg)`, opacity: 1, filter: 'brightness(1.35) saturate(1.2)', offset: 0.2 },
            { transform: `translate3d(${dx * 0.46 + orbit}px,${dy * 0.46 - orbit * 0.42}px,0) scale(1.04) rotate(${direction * 34}deg)`, opacity: 1, filter: 'brightness(1.65) saturate(1.45)', offset: 0.46 },
            { transform: `translate3d(${dx * 0.78 - orbit * 0.38}px,${dy * 0.78 + orbit * 0.34}px,0) scale(.72) rotate(${direction * 158}deg)`, opacity: 0.92, filter: 'brightness(2.05) saturate(1.55)', offset: 0.72 },
            { transform: `translate3d(${dx * 0.96}px,${dy * 0.96}px,0) scale(.32) rotate(${direction * 278}deg)`, opacity: 0.62, filter: 'brightness(2.35) saturate(1.7)', offset: 0.91 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.08) rotate(${direction * 360}deg)`, opacity: 0, filter: 'brightness(2.7) saturate(1.8)' },
          ],
      { duration, delay: index * 55, easing: 'cubic-bezier(.2,.72,.16,1)', fill: 'forwards' },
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
