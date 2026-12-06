import { otherPlayer, type PlayerId } from '../types/player';

interface RectSnapshot {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface CardSnapshot extends RectSnapshot {
  clone: HTMLElement;
}

export interface AttackPose {
  pitch: number;
  yaw: number;
  roll: number;
}

/** Inclina a carta conforme o vetor do ataque; espelhar dy espelha o movimento vertical. */
export function attackPoseForVector(dx: number, dy: number): AttackPose {
  const pathAngle = Math.atan2(dx, Math.max(1, Math.abs(dy))) * (180 / Math.PI);
  const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));
  return {
    pitch: -Math.sign(dy) * 16,
    yaw: clamp(pathAngle * 0.18, 9),
    roll: clamp(pathAngle * 0.42, 20),
  };
}

/** Ângulo CSS que faz o topo da carta apontar diretamente para o ponto de impacto. */
export function attackHeadingForVector(dx: number, dy: number): number {
  if (dx === 0 && dy === 0) return 0;
  return Math.atan2(dx, -dy) * (180 / Math.PI);
}

export function attackTransform(dx: number, dy: number, x: number, y: number, scale: number, poseStrength = 1): string {
  const pose = attackPoseForVector(dx, dy);
  const heading = attackHeadingForVector(dx, dy);
  return `perspective(900px) translate3d(${x}px,${y}px,0) rotateX(${pose.pitch * poseStrength}deg) rotateY(${pose.yaw * poseStrength}deg) rotateZ(${(heading + pose.roll * .3) * poseStrength}deg) scale(${scale})`;
}

export interface AttackVisualSnapshot {
  attacker: PlayerId;
  attackerSlot: number;
  target: number | 'direct';
  source: CardSnapshot;
  defender?: CardSnapshot;
  impact: RectSnapshot;
}

function rectSnapshot(element: HTMLElement): RectSnapshot | null {
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

function cloneCard(element: HTMLElement, rect: RectSnapshot, className: string, zIndex: number): CardSnapshot {
  const clone = element.cloneNode(true) as HTMLElement;
  const computed = getComputedStyle(element);
  const width = Number.parseFloat(computed.width) || rect.width;
  const height = Number.parseFloat(computed.height) || rect.height;
  clone.classList.add(className);
  clone.setAttribute('aria-hidden', 'true');
  Object.assign(clone.style, {
    position: 'fixed',
    left: `${rect.left + rect.width / 2 - width / 2}px`,
    top: `${rect.top + rect.height / 2 - height / 2}px`,
    width: `${width}px`,
    height: `${height}px`,
    margin: '0',
    zIndex: String(zIndex),
    pointerEvents: 'none',
    transform: computed.transform,
    transformOrigin: computed.transformOrigin,
  });
  return { clone, ...rect };
}

/** Captura cartas e coordenadas antes do motor remover ou transformar os slots. */
export function captureAttackVisual(attacker: PlayerId, attackerSlot: number, target: number | 'direct'): AttackVisualSnapshot | null {
  try {
    if (typeof document === 'undefined') return null;
    const sourceElement = document.querySelector<HTMLElement>(`[data-testid="${attacker}-monster-${attackerSlot}"] .card-wrap`);
    if (!sourceElement) return null;
    const sourceRect = rectSnapshot(sourceElement);
    if (!sourceRect) return null;
    const source = cloneCard(sourceElement, sourceRect, 'attack-visual-card attack-visual-attacker', 2147483002);
    const defender = otherPlayer(attacker);

    if (target === 'direct') {
      const bar = document.querySelector<HTMLElement>(`[data-testid="${defender}-bar"]`);
      const impact = bar ? rectSnapshot(bar) : null;
      if (!impact) return null;
      return { attacker, attackerSlot, target, source, impact };
    }

    const targetElement = document.querySelector<HTMLElement>(`[data-testid="${defender}-monster-${target}"] .card-wrap`);
    if (!targetElement) return null;
    const targetRect = rectSnapshot(targetElement);
    if (!targetRect) return null;
    const targetClone = cloneCard(targetElement, targetRect, 'attack-visual-card attack-visual-defender', 2147483001);
    return { attacker, attackerSlot, target, source, defender: targetClone, impact: targetRect };
  } catch {
    // Captura visual não pode impedir o motor de aceitar uma ação válida.
    return null;
  }
}

function removeWhenDone(element: HTMLElement, animation: Animation): void {
  animation.onfinish = () => element.remove();
  animation.oncancel = () => element.remove();
}

function makeAttackTrail(sourceX: number, sourceY: number, impactX: number, impactY: number, thickness: number, duration: number): void {
  const dx = impactX - sourceX;
  const dy = impactY - sourceY;
  const length = Math.hypot(dx, dy);
  if (!length) return;
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);
  const trail = document.createElement('div');
  trail.className = 'attack-visual-trail';
  trail.setAttribute('aria-hidden', 'true');
  Object.assign(trail.style, {
    left: `${sourceX}px`,
    top: `${sourceY}px`,
    width: `${length}px`,
    height: `${thickness}px`,
    transformOrigin: '0 50%',
  });
  document.body.appendChild(trail);
  const transform = `translateY(-50%) rotate(${angle}deg)`;
  const animation = trail.animate(
    [
      { transform: `${transform} scaleX(0)`, opacity: 0 },
      { transform: `${transform} scaleX(.42)`, opacity: .96, offset: .38 },
      { transform: `${transform} scaleX(.92)`, opacity: .8, offset: .78 },
      { transform: `${transform} scaleX(1)`, opacity: 0 },
    ],
    { duration, delay: 55, easing: 'cubic-bezier(.12,.72,.18,1)', fill: 'forwards' },
  );
  removeWhenDone(trail, animation);
}

function makeImpact(x: number, y: number, size: number, delay: number): HTMLElement {
  const flare = document.createElement('div');
  flare.className = 'attack-impact-flare';
  flare.setAttribute('aria-hidden', 'true');
  Object.assign(flare.style, {
    left: `${x}px`,
    top: `${y}px`,
    width: `${size}px`,
    height: `${size}px`,
  });
  document.body.appendChild(flare);
  const animation = flare.animate(
    [
      { transform: 'translate(-50%, -50%) scale(.15) rotate(-25deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(.92) rotate(12deg)', opacity: 1, offset: 0.34 },
      { transform: 'translate(-50%, -50%) scale(1.36) rotate(0deg)', opacity: 0.88, offset: 0.58 },
      { transform: 'translate(-50%, -50%) scale(1.9) rotate(14deg)', opacity: 0 },
    ],
    { duration: 560, delay, easing: 'cubic-bezier(.14,.72,.18,1)', fill: 'forwards' },
  );
  removeWhenDone(flare, animation);
  return flare;
}

function reducedMotion(): boolean {
  try {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

/** Executa apenas FX. A ação e os resultados mecânicos já foram resolvidos pelo motor. */
export function playAttackVisual(snapshot: AttackVisualSnapshot | null): void {
  if (!snapshot || typeof window === 'undefined' || reducedMotion() || typeof snapshot.source.clone.animate !== 'function') return;
  const discardClones = () => {
    try { snapshot.source.clone.remove(); } catch { /* limpeza best-effort */ }
    try { snapshot.defender?.clone.remove(); } catch { /* limpeza best-effort */ }
  };
  const animate = () => {
    try {
    const source = snapshot.source.clone;
    document.body.appendChild(source);
    const impactX = snapshot.impact.left + snapshot.impact.width / 2;
    const impactY = snapshot.impact.top + snapshot.impact.height / 2;
    const sourceX = snapshot.source.left + snapshot.source.width / 2;
    const sourceY = snapshot.source.top + snapshot.source.height / 2;
    const dx = impactX - sourceX;
    const dy = impactY - sourceY;
    const direction = dx === 0 ? (snapshot.attacker === 'player' ? 1 : -1) : Math.sign(dx);
    const distance = Math.hypot(dx, dy) || 1;
    const recoilDistance = Math.min(20, snapshot.source.width * 0.3);
    const recoilX = -(dx / distance) * recoilDistance;
    const recoilY = -(dy / distance) * recoilDistance;
    const duration = snapshot.target === 'direct' ? 780 : 720;
    const impactDelay = Math.round(duration * 0.72);
    makeAttackTrail(sourceX, sourceY, impactX, impactY, Math.max(3, Math.min(9, snapshot.source.height * 0.06)), impactDelay - 55);
    const sourceAnimation = source.animate(
      [
        { transform: attackTransform(dx, dy, 0, 0, 1, 0), opacity: 1, filter: 'brightness(1)', offset: 0 },
        { transform: attackTransform(dx, dy, recoilX * .35, recoilY * .35, .94, .12), opacity: 1, filter: 'brightness(1.18)', offset: 0.12 },
        { transform: attackTransform(dx, dy, dx * .12, dy * .12, .98, .48), opacity: 1, filter: 'brightness(1.42) saturate(1.08)', offset: 0.25 },
        { transform: attackTransform(dx, dy, dx * .82, dy * .82, 1.12), opacity: 1, filter: 'brightness(1.82) saturate(1.2)', offset: 0.68 },
        { transform: attackTransform(dx, dy, dx, dy, 1.08, 1.08), opacity: 1, filter: 'brightness(2.6) saturate(1.35)', offset: 0.76 },
        { transform: attackTransform(dx, dy, dx + recoilX * .55, dy + recoilY * .55, .96, 1), opacity: 0.94, filter: 'brightness(1.9)', offset: 0.84 },
        { transform: attackTransform(dx, dy, dx + recoilX, dy + recoilY, .86, .92), opacity: 0, filter: 'brightness(1.2)', offset: 1 },
      ],
      { duration, easing: 'cubic-bezier(.18,.72,.22,1)', fill: 'forwards' },
    );
    removeWhenDone(source, sourceAnimation);

    if (snapshot.defender) {
      const target = snapshot.defender.clone;
      document.body.appendChild(target);
      const shake = Math.min(9, snapshot.defender.width * 0.16);
      const targetAnimation = target.animate(
        [
          { transform: 'perspective(700px) translate3d(0,0,0) scale(1) rotateY(0deg)', opacity: 1, filter: 'brightness(1)' },
          { transform: `perspective(700px) translate3d(${direction * shake}px,0,0) rotate(${direction * 1.2}deg) scale(1.035) rotateY(0deg)`, opacity: 1, filter: 'brightness(2.65) sepia(.3) saturate(1.75)', offset: 0.18 },
          { transform: `perspective(700px) translate3d(${-direction * shake * 0.78}px,1px,0) rotate(${-direction * 0.8}deg) scale(1.015) rotateY(0deg)`, opacity: 1, filter: 'brightness(1.55)', offset: 0.46 },
          { transform: 'perspective(700px) translate3d(0,0,0) scale(.98) rotateY(68deg)', opacity: 0.72, filter: 'brightness(1.35)', offset: 0.82 },
          { transform: 'perspective(700px) translate3d(0,0,0) scale(.94) rotateY(90deg)', opacity: 0, filter: 'brightness(1)', offset: 1 },
        ],
        { duration: 610, delay: impactDelay, easing: 'cubic-bezier(.18,.72,.22,1)', fill: 'forwards' },
      );
      removeWhenDone(target, targetAnimation);
    } else {
      const defenderBar = document.querySelector<HTMLElement>(`[data-testid="${otherPlayer(snapshot.attacker)}-bar"]`);
      defenderBar?.animate(
        [
          { transform: 'translate3d(0,0,0) scale(1)', filter: 'brightness(1)', boxShadow: '0 6px 18px rgba(0,0,0,.45)' },
          { transform: `translate3d(${direction * 9}px,0,0) rotate(${direction * 0.7}deg) scale(1.018)`, filter: 'brightness(1.85)', boxShadow: '0 0 0 2px rgba(255,218,142,.92), 0 0 30px rgba(224,68,68,.82)', offset: 0.25 },
          { transform: `translate3d(${-direction * 7}px,0,0) rotate(${-direction * 0.5}deg) scale(1.008)`, filter: 'brightness(1.38)', boxShadow: '0 0 0 1px rgba(255,218,142,.6), 0 0 20px rgba(224,68,68,.55)', offset: 0.52 },
          { transform: 'translate3d(0,0,0) scale(1)', filter: 'brightness(1)', boxShadow: '0 6px 18px rgba(0,0,0,.45)' },
        ],
        { duration: 550, delay: impactDelay, easing: 'ease-out' },
      );
    }

    makeImpact(impactX, impactY, Math.max(64, Math.min(188, snapshot.impact.width * 1.52)), impactDelay);
    } catch {
      // Falha em WAAPI/DOM encerra apenas a apresentação, nunca a ação ou o turno.
      discardClones();
    }
  };
  const firstFrame = () => {
    try { requestAnimationFrame(animate); } catch { discardClones(); }
  };
  try { requestAnimationFrame(firstFrame); } catch { discardClones(); }
}
