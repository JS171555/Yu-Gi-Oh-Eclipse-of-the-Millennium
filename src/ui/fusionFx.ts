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

function showFusionFlash(x: number, y: number, size: number): void {
  const flash = document.createElement('div');
  flash.className = 'fusion-screen-flash';
  flash.setAttribute('aria-hidden', 'true');
  const diameter = Math.min(1400, Math.max(520, Math.max(window.innerWidth, window.innerHeight) * 0.88));
  Object.assign(flash.style, {
    left: `${x}px`,
    top: `${y}px`,
    width: `${diameter}px`,
    height: `${diameter}px`,
  });
  document.body.appendChild(flash);
  const flashAnimation = flash.animate(
    [
      { transform: 'translate(-50%, -50%) scale(.08) rotate(-7deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(.64) rotate(2deg)', opacity: 0.78, offset: 0.2 },
      { transform: 'translate(-50%, -50%) scale(1.02) rotate(-1deg)', opacity: 1, offset: 0.42 },
      { transform: 'translate(-50%, -50%) scale(1.24) rotate(1deg)', opacity: 0.92, offset: 0.61 },
      { transform: 'translate(-50%, -50%) scale(1.54) rotate(0deg)', opacity: 0 },
    ],
    { duration: 980, delay: 620, easing: 'cubic-bezier(.12,.72,.22,1)', fill: 'forwards' },
  );
  flashAnimation.onfinish = () => flash.remove();
  flashAnimation.oncancel = () => flash.remove();

  const count = 12;
  for (let index = 0; index < count; index++) {
    const angle = (Math.PI * 2 * index) / count + (index % 2) * 0.16;
    const distance = size * (0.3 + (index % 4) * 0.1);
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance * 0.62 - size * (0.05 + (index % 3) * 0.025);
    const shard = document.createElement('span');
    shard.className = `fusion-shard fusion-shard--${index % 3}`;
    shard.setAttribute('aria-hidden', 'true');
    Object.assign(shard.style, {
      left: `${x}px`,
      top: `${y}px`,
      width: `${2 + (index % 4) * 1.5}px`,
      height: `${3 + (index % 3) * 2}px`,
      marginLeft: `${-1 - (index % 4) * 0.75}px`,
      marginTop: `${-1.5 - (index % 3)}px`,
    });
    document.body.appendChild(shard);
    const animation = shard.animate(
      [
        { transform: 'translate3d(0,0,0) scale(.2) rotate(0deg)', opacity: 0 },
        { transform: `translate3d(${dx * 0.12}px,${dy * 0.12}px,0) scale(1.4) rotate(${index % 2 ? 34 : -34}deg)`, opacity: 1, offset: 0.22 },
        { transform: `translate3d(${dx}px,${dy}px,0) scale(.3) rotate(${index % 2 ? 96 : -96}deg)`, opacity: 0 },
      ],
      { duration: 440 + (index % 3) * 70, delay: 610 + (index % 4) * 24, easing: 'cubic-bezier(.18,.72,.18,1)', fill: 'forwards' },
    );
    animation.onfinish = () => shard.remove();
    animation.oncancel = () => shard.remove();
  }
}

function showDiscardCore(x: number, y: number, size: number): void {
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

function revealFusionResult(target: HTMLElement, rect: DOMRect): void {
  const sourceFace = target.querySelector<HTMLElement>('.fm-card');
  if (!sourceFace || !rect.width || !rect.height) return;

  const clone = target.cloneNode(true) as HTMLElement;
  clone.classList.remove('fx-fusion-player', 'fx-fusion-opponent');
  clone.classList.add('fusion-result-flight');
  clone.setAttribute('aria-hidden', 'true');
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    zIndex: '2147483004',
    pointerEvents: 'none',
  });
  const front = clone.querySelector<HTMLElement>('.fm-card');
  if (!front) return;
  front.classList.add('fusion-result-front');
  const back = document.createElement('div');
  back.className = 'fm-card-back fusion-result-back';
  back.setAttribute('aria-hidden', 'true');
  clone.insertBefore(back, front);

  const previousVisibility = target.style.visibility;
  target.style.visibility = 'hidden';
  document.body.appendChild(clone);
  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    target.style.visibility = previousVisibility;
    clone.remove();
  };
  try {
    const animation = clone.animate(
      [
        { transform: 'perspective(900px) translate3d(0,16px,0) scale(.16) rotateY(180deg) rotateZ(-8deg)', opacity: 0, filter: 'brightness(2.2)' },
        { transform: 'perspective(900px) translate3d(0,0,0) scale(.78) rotateY(180deg) rotateZ(3deg)', opacity: 1, filter: 'brightness(1.75)', offset: 0.2 },
        { transform: 'perspective(900px) translate3d(0,-3px,0) scale(1.12) rotateY(92deg) rotateZ(0deg)', opacity: 1, filter: 'brightness(1.35)', offset: 0.52 },
        { transform: 'perspective(900px) translate3d(0,0,0) scale(1.04) rotateY(-8deg) rotateZ(2deg)', opacity: 1, filter: 'brightness(1.16)', offset: 0.76 },
        { transform: 'perspective(900px) translate3d(0,0,0) scale(1.06) rotateY(3deg) rotateZ(-1deg)', opacity: 1, filter: 'brightness(1.08)', offset: 0.9 },
        { transform: 'perspective(900px) translate3d(0,0,0) scale(1) rotateY(0deg) rotateZ(0deg)', opacity: 1, filter: 'none' },
      ],
      { duration: 1320, delay: 760, easing: 'cubic-bezier(.2,.76,.18,1)', fill: 'both' },
    );
    animation.onfinish = restore;
    animation.oncancel = restore;
  } catch {
    restore();
  }
}

function animateSources(sources: readonly FusionSource[], x: number, y: number, failed: boolean): void {
  if (!sources.length || reducedMotion()) return;
  const size = Math.min(230, Math.max(100, Math.min(window.innerWidth, window.innerHeight) * 0.24));
  if (failed) showDiscardCore(x, y, size);
  else showFusionFlash(x, y, size);
  sources.forEach((source, index) => {
    const clone = source.clone;
    document.body.appendChild(clone);
    const dx = x - source.left - source.width / 2;
    const dy = y - source.top - source.height / 2;
    const direction = index % 2 === 0 ? -1 : 1;
    const orbit = failed ? 0 : direction * Math.min(44, source.width * 0.28);
    const duration = failed ? 540 : 1480;
    const animation = clone.animate(
      failed
        ? [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(${dx * 0.48}px,${dy * 0.48}px,0) scale(.86) rotate(9deg)`, opacity: 1, filter: 'brightness(1.45) sepia(.4)', offset: 0.45 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.18) rotate(34deg)`, opacity: 0, filter: 'brightness(1.9) sepia(.8)' },
          ]
        : [
            { transform: 'translate3d(0,0,0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
            { transform: `translate3d(0,-12px,0) scale(1.08) rotate(${direction * 2}deg) rotateY(0deg)`, opacity: 1, filter: 'brightness(1.3)', offset: 0.12 },
            { transform: `translate3d(${dx * 0.18 - orbit}px,${dy * 0.18 - orbit * 0.2}px,0) scale(1.13) rotate(${direction * 8}deg) rotateY(${direction * 52}deg)`, opacity: 1, filter: 'brightness(1.48)', offset: 0.31 },
            { transform: `translate3d(${dx * 0.45 + orbit}px,${dy * 0.45 - orbit * 0.34}px,0) scale(1.02) rotate(${direction * 20}deg) rotateY(${direction * 188}deg)`, opacity: 1, filter: 'brightness(1.72)', offset: 0.55 },
            { transform: `translate3d(${dx * 0.78 - orbit * 0.35}px,${dy * 0.78 + orbit * 0.3}px,0) scale(.72) rotate(${direction * 32}deg) rotateY(${direction * 370}deg)`, opacity: 0.92, filter: 'brightness(2)', offset: 0.78 },
            { transform: `translate3d(${dx * 0.98}px,${dy * 0.98}px,0) scale(.24) rotate(${direction * 42}deg) rotateY(${direction * 525}deg)`, opacity: 0.6, filter: 'brightness(2.4)', offset: 0.93 },
            { transform: `translate3d(${dx}px,${dy}px,0) scale(.04) rotate(${direction * 48}deg) rotateY(${direction * 720}deg)`, opacity: 0, filter: 'brightness(3)' },
          ],
      { duration, delay: index * 72, easing: 'cubic-bezier(.3,.68,.18,1)', fill: 'forwards' },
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
    if (target && rect) revealFusionResult(target, rect);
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
