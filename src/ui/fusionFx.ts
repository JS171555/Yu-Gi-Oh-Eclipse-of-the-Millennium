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

function showVortex(x: number, y: number, size: number, failed: boolean): void {
  const vortex = document.createElement('div');
  vortex.className = `fusion-vortex${failed ? ' is-failed' : ''}`;
  vortex.setAttribute('aria-hidden', 'true');
  Object.assign(vortex.style, { left: `${x}px`, top: `${y}px`, width: `${size}px`, height: `${size}px` });
  document.body.appendChild(vortex);
  const animation = vortex.animate(
    failed
      ? [
          { transform: 'translate(-50%, -50%) scale(.12) rotate(0deg)', opacity: 0 },
          { transform: 'translate(-50%, -50%) scale(1.08) rotate(150deg)', opacity: 0.9, offset: 0.45 },
          { transform: 'translate(-50%, -50%) scale(.05) rotate(310deg)', opacity: 0 },
        ]
      : [
          { transform: 'translate(-50%, -50%) scale(.12) rotate(-70deg)', opacity: 0 },
          { transform: 'translate(-50%, -50%) scale(1.18) rotate(175deg)', opacity: 0.98, offset: 0.48 },
          { transform: 'translate(-50%, -50%) scale(.86) rotate(300deg)', opacity: 0.84, offset: 0.72 },
          { transform: 'translate(-50%, -50%) scale(1.32) rotate(475deg)', opacity: 0 },
        ],
    { duration: failed ? 560 : 820, easing: 'cubic-bezier(.18,.72,.22,1)', fill: 'forwards' },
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
    const orbit = failed ? 0 : (index % 2 === 0 ? -1 : 1) * Math.min(36, source.width * 0.24);
    const duration = failed ? 540 : 720;
    const animation = clone.animate(
      failed
        ? [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(${dx * 0.48}px,${dy * 0.48}px,0) scale(.86) rotate(9deg)`, opacity: 1, filter: 'brightness(1.45) sepia(.4)', offset: 0.45 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.18) rotate(34deg)`, opacity: 0, filter: 'brightness(1.9) sepia(.8)' },
          ]
        : [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(${dx * 0.48 + orbit}px,${dy * 0.48 - orbit * 0.3}px,0) scale(1.08) rotate(${index % 2 ? 10 : -10}deg)`, opacity: 1, filter: 'brightness(1.6) saturate(1.3)', offset: 0.36 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.78) rotate(${index % 2 ? 155 : -155}deg)`, opacity: 0.96, filter: 'brightness(2.15) saturate(1.5)', offset: 0.72 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.16) rotate(${index % 2 ? 360 : -360}deg)`, opacity: 0, filter: 'brightness(2.8) saturate(1.6)' },
          ],
      { duration, delay: index * 45, easing: 'cubic-bezier(.18,.72,.22,1)', fill: 'forwards' },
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
