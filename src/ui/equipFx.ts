import { somEquipRecusado } from './duelSfx';
import { db } from '../data';
import type { GameAction, GameState } from '../types/game';
import type { PlayerId } from '../types/player';

export interface EquipActivation {
  player: PlayerId;
  equipId: number;
  slot: number;
}

interface EquipRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface PreparedEquipActivation extends Omit<EquipActivation, 'slot'> {
  id: number;
  sourceRect: EquipRect | null;
  sourceCard: HTMLElement | null;
}

let nextId = 1;
const prepared: PreparedEquipActivation[] = [];

function rectOf(element: Element | null | undefined): EquipRect | null {
  if (!element || !('getBoundingClientRect' in element)) return null;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

function captureSource(selector: string): { rect: EquipRect | null; card: HTMLElement | null } {
  if (typeof document === 'undefined') return { rect: null, card: null };
  const container = document.querySelector<HTMLElement>(selector);
  const card = container?.querySelector<HTMLElement>('.card-wrap') ?? null;
  const cardRect = rectOf(card);
  if (card && cardRect) return { rect: cardRect, card: card.cloneNode(true) as HTMLElement };

  const slotRect = rectOf(container);
  if (!slotRect) return { rect: null, card: null };
  const width = slotRect.width * 0.686;
  return {
    rect: {
      left: slotRect.left + (slotRect.width - width) / 2,
      top: slotRect.top,
      width,
      height: slotRect.height,
    },
    card: null,
  };
}

function remember(player: PlayerId, equipId: number, selector: string): number {
  const source = captureSource(selector);
  const entry: PreparedEquipActivation = {
    id: nextId++,
    player,
    equipId,
    sourceRect: source.rect,
    sourceCard: source.card,
  };
  prepared.push(entry);
  setTimeout(() => {
    const index = prepared.findIndex((item) => item.id === entry.id);
    if (index >= 0) prepared.splice(index, 1);
  }, 5000);
  return entry.id;
}

/** Captura a carta antes do despacho, quando a jogada do jogador a remove da mão ou da zona de magia. */
export function prepareEquipActivations(action: GameAction, game: GameState): number[] {
  if (typeof document === 'undefined') return [];
  const ids: number[] = [];

  if (action.type === 'play' && !action.faceDown) {
    for (const handIndex of action.handIndices) {
      const equipId = game.players.player.hand[handIndex];
      if (equipId === undefined || db.findCard(equipId)?.kind !== 'equip') continue;
      ids.push(remember('player', equipId, `[data-testid="hand-card-${handIndex}"]`));
    }
  } else if (action.type === 'activateSet') {
    const spell = game.players.player.spells[action.spellSlot];
    if (spell && db.findCard(spell.cardId)?.kind === 'equip') {
      ids.push(remember('player', spell.cardId, `[data-testid="player-spell-${action.spellSlot}"]`));
    }
  }

  return ids;
}

export function cancelPreparedEquipActivations(ids: readonly number[]): void {
  if (ids.length === 0) return;
  const discard = new Set(ids);
  for (let index = prepared.length - 1; index >= 0; index -= 1) {
    if (discard.has(prepared[index].id)) prepared.splice(index, 1);
  }
}

/** Mantém apenas os planos cujos equipamentos realmente foram anexados pelo motor. */
export function retainAppliedEquipActivations(ids: readonly number[], equipIds: readonly number[]): void {
  const remainingCounts = new Map<number, number>();
  for (const equipId of equipIds) remainingCounts.set(equipId, (remainingCounts.get(equipId) ?? 0) + 1);
  const keep = new Set<number>();

  for (const id of ids) {
    const entry = prepared.find((item) => item.id === id);
    if (!entry) continue;
    const count = remainingCounts.get(entry.equipId) ?? 0;
    if (count > 0) {
      keep.add(id);
      remainingCounts.set(entry.equipId, count - 1);
    }
  }

  for (const id of ids) if (!keep.has(id)) cancelPreparedEquipActivations([id]);
}

function takePrepared(player: PlayerId, equipId: number): PreparedEquipActivation | undefined {
  const index = prepared.findIndex((entry) => entry.player === player && entry.equipId === equipId);
  return index < 0 ? undefined : prepared.splice(index, 1)[0];
}

function sourceFromPreviousSet(
  player: PlayerId,
  equipId: number,
  previous: GameState | null,
): { rect: EquipRect | null; card: HTMLElement | null } {
  if (typeof document === 'undefined' || !previous) return { rect: null, card: null };
  const slot = previous.players[player].spells.findIndex((spell) => spell?.cardId === equipId && spell.faceDown);
  if (slot < 0) return { rect: null, card: null };
  return captureSource(`[data-testid="${player}-spell-${slot}"]`);
}

function fallbackSource(player: PlayerId, target: EquipRect): EquipRect | null {
  if (typeof document === 'undefined') return null;
  const anchor = player === 'player'
    ? document.querySelector('[data-testid="hand"]')
    : document.querySelector(`[data-testid="${player}-bar"]`);
  const anchorRect = rectOf(anchor);
  if (!anchorRect) return null;
  const width = Math.max(20, Math.min(48, target.width * 0.58));
  const height = width * (86 / 59);
  return {
    left: anchorRect.left + (anchorRect.width - width) / 2,
    top: anchorRect.top + (anchorRect.height - height) / 2,
    width,
    height,
  };
}

function targetRectFor(player: PlayerId, slot: number): EquipRect | null {
  if (typeof document === 'undefined') return null;
  const targetSlot = document.querySelector(`[data-testid="${player}-monster-${slot}"]`);
  return rectOf(targetSlot?.querySelector('.card-wrap')) ?? rectOf(targetSlot);
}

export interface EquipRejectionAttempt {
  player: PlayerId;
  equipId: number;
  source: { kind: 'hand' | 'spell'; slot: number };
  targetSlot: number;
}

/** Identifica a tentativa, sem depender do duelista ou da zona de origem. */
export function getEquipRejectionAttempt(game: GameState, action: GameAction): EquipRejectionAttempt | null {
  const player = game.active;
  let equipId: number | undefined;
  let targetSlot: number | undefined;
  let source: EquipRejectionAttempt['source'] | undefined;

  if (action.type === 'play' && action.handIndices.length === 1 && action.fieldSlot !== undefined) {
    const handIndex = action.handIndices[0];
    equipId = handIndex === undefined ? undefined : game.players[player].hand[handIndex];
    targetSlot = action.fieldSlot;
    if (handIndex !== undefined) source = { kind: 'hand', slot: handIndex };
  } else if (action.type === 'activateSet' && action.targetSlot !== undefined) {
    const spell = game.players[player].spells[action.spellSlot];
    equipId = spell?.faceDown ? spell.cardId : undefined;
    targetSlot = action.targetSlot;
    source = { kind: 'spell', slot: action.spellSlot };
  }

  if (equipId === undefined || targetSlot === undefined || !source || db.findCard(equipId)?.kind !== 'equip') return null;
  const target = game.players[player].monsters[targetSlot];
  if (!target || db.canEquip(target.cardId, equipId)) return null;
  return { player, equipId, source, targetSlot };
}

/** Mostra a mesma recusa para qualquer Equip; o estado nunca é alterado. */
export function playEquipRejection(attempt: EquipRejectionAttempt): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const { player, source, targetSlot } = attempt;
  const sourceSelector = source.kind === 'hand'
    ? (player === 'player' ? `[data-testid="hand-card-${source.slot}"]` : `[data-testid="${player}-bar"]`)
    : `[data-testid="${player}-spell-${source.slot}"]`;
  const sourceContainer = document.querySelector<HTMLElement>(sourceSelector);
  const sourceCard = sourceContainer?.querySelector<HTMLElement>('.card-wrap') ?? null;
  const targetContainer = document.querySelector<HTMLElement>(`[data-testid="${player}-monster-${targetSlot}"]`);
  const targetCard = targetContainer?.querySelector<HTMLElement>('.card-wrap') ?? null;
  const targetRect = rectOf(targetCard) ?? rectOf(targetContainer);
  if (!targetRect) return;
  somEquipRecusado.tocar();
  const sourceRect = rectOf(sourceCard) ?? rectOf(sourceContainer) ?? fallbackSource(player, targetRect);

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const supportsAnimation = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
  if (reducedMotion || !supportsAnimation) {
    targetCard?.classList.add('equip-rejection-static');
    window.setTimeout(() => targetCard?.classList.remove('equip-rejection-static'), 560);
    return;
  }

  const centerX = targetRect.left + targetRect.width / 2;
  const centerY = targetRect.top + targetRect.height / 2;
  const impact = document.createElement('div');
  impact.className = 'equip-rejection-impact';
  impact.setAttribute('aria-hidden', 'true');
  const impactSize = Math.max(78, targetRect.width * 1.28, targetRect.height * 1.16);
  Object.assign(impact.style, {
    left: `${centerX}px`,
    top: `${centerY}px`,
    width: `${impactSize}px`,
    height: `${impactSize}px`,
  });
  document.body.appendChild(impact);

  let flight: HTMLElement | null = null;
  if (sourceRect) {
    const hasCardFace = Boolean(sourceCard);
    flight = hasCardFace ? sourceCard!.cloneNode(true) as HTMLElement : document.createElement('div');
    flight.classList.add('equip-rejection-flight');
    flight.setAttribute('aria-hidden', 'true');
    if (!hasCardFace) {
      const coreSize = Math.max(14, Math.min(24, targetRect.width * 0.2));
      flight.style.borderRadius = '50%';
      flight.style.background = 'radial-gradient(circle, rgba(255,249,218,.98) 0 12%, rgba(255,163,122,.9) 26%, rgba(209,57,76,.34) 61%, transparent 78%)';
      flight.style.boxShadow = '0 0 12px rgba(255,162,120,.94), 0 0 22px rgba(207,59,76,.68)';
      flight.style.width = `${coreSize}px`;
      flight.style.height = `${coreSize}px`;
      flight.style.left = `${sourceRect.left + sourceRect.width / 2 - coreSize / 2}px`;
      flight.style.top = `${sourceRect.top + sourceRect.height / 2 - coreSize / 2}px`;
    }
    Object.assign(flight.style, {
      position: 'fixed',
      ...(hasCardFace ? { left: `${sourceRect.left}px`, top: `${sourceRect.top}px`, width: `${sourceRect.width}px`, height: `${sourceRect.height}px` } : {}),
      margin: '0',
      transformOrigin: 'center center',
      pointerEvents: 'none',
      zIndex: '2147483001',
    });
    document.body.appendChild(flight);
    const dx = centerX - (sourceRect.left + sourceRect.width / 2);
    const dy = centerY - (sourceRect.top + sourceRect.height / 2);
    flight.animate(
      [
        { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1)' },
        { offset: 0.54, transform: `translate3d(${dx * 0.7}px, ${dy * 0.7}px, 0) scale(.9) rotate(-3deg)`, opacity: 1, filter: 'brightness(1.24)' },
        { offset: 0.66, transform: `translate3d(${dx * 0.58}px, ${dy * 0.58}px, 0) scale(.84) rotate(3deg)`, opacity: 1, filter: 'brightness(1.62) saturate(1.28)' },
        { transform: 'translate3d(0, 0, 0) scale(.94) rotate(-2deg)', opacity: 0, filter: 'brightness(1.2)' },
      ],
      { duration: 760, easing: 'cubic-bezier(.18,.76,.2,1)', fill: 'both' },
    );
  }

  targetCard?.animate(
    [
      { transform: 'translate3d(0, 0, 0)', filter: 'none' },
      { offset: 0.36, transform: 'translate3d(-4px, 0, 0)', filter: 'brightness(1.24) sepia(.32) saturate(1.4)' },
      { offset: 0.68, transform: 'translate3d(3px, 0, 0)', filter: 'brightness(1.12) sepia(.2)' },
      { transform: 'translate3d(0, 0, 0)', filter: 'none' },
    ],
    { duration: 440, delay: 330, easing: 'ease-out' },
  );
  const cleanup = () => {
    window.clearTimeout(cleanupTimer);
    flight?.remove();
    impact.remove();
  };
  const cleanupTimer = window.setTimeout(cleanup, 1250);
}

/** Reproduz o feixe, o voo da carta e um anel de impacto; não altera o estado do duelo. */
export function playEquipActivation(activation: EquipActivation, previous: GameState | null): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const targetRect = targetRectFor(activation.player, activation.slot);
  if (!targetRect) return;

  const preparedEntry = takePrepared(activation.player, activation.equipId);
  const previousSet = preparedEntry
    ? { rect: null, card: null }
    : sourceFromPreviousSet(activation.player, activation.equipId, previous);
  const sourceRect = preparedEntry?.sourceRect ?? previousSet.rect ?? fallbackSource(activation.player, targetRect);
  if (!sourceRect) return;

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const animate = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
  if (!animate) return;

  const startX = sourceRect.left + sourceRect.width / 2;
  const startY = sourceRect.top + sourceRect.height / 2;
  const endX = targetRect.left + targetRect.width / 2;
  const endY = targetRect.top + targetRect.height / 2;
  const dx = endX - startX;
  const dy = endY - startY;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  const link = document.createElement('div');
  link.className = 'equip-energy-link';
  Object.assign(link.style, {
    position: 'fixed',
    left: `${startX}px`,
    top: `${startY}px`,
    width: `${Math.max(1, length)}px`,
    transformOrigin: 'left center',
    pointerEvents: 'none',
    zIndex: '2147483000',
  });
  document.body.appendChild(link);

  const flight = preparedEntry?.sourceCard ?? previousSet.card ?? document.createElement('div');
  if (!preparedEntry?.sourceCard && !previousSet.card) flight.classList.add('equip-energy-core');
  flight.classList.add('equip-activation-flight');
  flight.setAttribute('aria-hidden', 'true');
  const hasCardFace = Boolean(preparedEntry?.sourceCard || previousSet.card);
  const flightWidth = hasCardFace ? sourceRect.width : 20;
  const flightHeight = hasCardFace ? sourceRect.height : 20;
  Object.assign(flight.style, {
    position: 'fixed',
    left: `${startX - flightWidth / 2}px`,
    top: `${startY - flightHeight / 2}px`,
    width: `${flightWidth}px`,
    height: `${flightHeight}px`,
    margin: '0',
    transformOrigin: 'center center',
    pointerEvents: 'none',
    zIndex: '2147483001',
  });
  document.body.appendChild(flight);

  const impact = document.createElement('div');
  impact.className = 'equip-target-impact';
  impact.setAttribute('aria-hidden', 'true');
  const impactSize = Math.max(76, targetRect.width * 1.28, targetRect.height * 1.14);
  Object.assign(impact.style, {
    left: `${endX}px`,
    top: `${endY}px`,
    width: `${impactSize}px`,
    height: `${impactSize}px`,
  });
  document.body.appendChild(impact);
  let impactTimer: number | undefined;
  const removeImpact = () => {
    if (impactTimer !== undefined) window.clearTimeout(impactTimer);
    impact.remove();
  };
  impact.addEventListener('animationend', removeImpact, { once: true });
  impactTimer = window.setTimeout(removeImpact, 1700);

  const easing = 'cubic-bezier(0.18, 0.76, 0.2, 1)';
  const connectionAnimation = link.animate(
    [
      { transform: `rotate(${angle}deg) scaleX(0.015)`, opacity: 0 },
      { transform: `rotate(${angle}deg) scaleX(1)`, opacity: 0.92, offset: 0.62 },
      { transform: `rotate(${angle}deg) scaleX(1)`, opacity: 0.58, offset: 0.82 },
      { transform: `rotate(${angle}deg) scaleX(1.015)`, opacity: 0 },
    ],
    { duration: 720, easing, fill: 'both' },
  );
  const flightAnimation = flight.animate(
    [
      { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', opacity: 1, filter: 'brightness(1.05)' },
      { transform: `translate3d(${dx * 0.68}px, ${dy * 0.68}px, 0) scale(0.84) rotate(4deg)`, opacity: 1, filter: 'brightness(1.42)', offset: 0.68 },
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.18) rotate(-5deg)`, opacity: 0, filter: 'brightness(1.9)' },
    ],
    { duration: 720, easing, fill: 'forwards' },
  );

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    window.clearTimeout(cleanupTimer);
    link.remove();
    flight.remove();
  };
  const cleanupTimer = window.setTimeout(cleanup, 1500);
  connectionAnimation.onfinish = cleanup;
  connectionAnimation.oncancel = cleanup;
  flightAnimation.onfinish = cleanup;
  flightAnimation.oncancel = cleanup;
}

/** Lista os equipamentos e slots que mudaram agora, incluindo cadeia de fusão. */
export function newlyAttachedEquips(
  before: GameState,
  after: GameState,
  player: PlayerId,
): Array<{ equipId: number; slot: number }> {
  const added: Array<{ equipId: number; slot: number }> = [];
  for (let slot = 0; slot < after.players[player].monsters.length; slot += 1) {
    const currentMonster = after.players[player].monsters[slot];
    if (!currentMonster) continue;
    const previousMonster = before.players[player].monsters[slot];
    const previousCounts = new Map<number, number>();
    for (const equipId of previousMonster?.equipCardIds ?? []) {
      previousCounts.set(equipId, (previousCounts.get(equipId) ?? 0) + 1);
    }

    for (const equipId of currentMonster.equipCardIds) {
      const count = previousCounts.get(equipId) ?? 0;
      if (count > 0) previousCounts.set(equipId, count - 1);
      else added.push({ equipId, slot });
    }
  }
  return added;
}
