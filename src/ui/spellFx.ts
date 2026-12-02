import { db } from '../data';
import { SPELL_SLOTS } from '../types/field';
import type { GameAction, GameEvent, GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import { useUiStore } from './uiStore';

export interface SpellEntryRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface SpellEntryVisual {
  id: number;
  player: PlayerId;
  slot: number;
  cardId: number;
  faceDown: boolean;
  sourceRect: SpellEntryRect;
  targetRect: SpellEntryRect;
  phase: 'flying' | 'landed';
}

interface PreparedSpellEntry {
  id: number;
  player: PlayerId;
  cardId: number;
  slot: number;
  faceDown: boolean;
  sourceRect: SpellEntryRect | null;
}

let nextEntryId = 1;
const preparedEntries: PreparedSpellEntry[] = [];
const pendingEntries = new Map<string, Promise<void>>();
const entryResolvers = new Map<number, () => void>();
const entryKeys = new Map<number, string>();
const finishingEntries = new Set<number>();

const eventKey = (player: PlayerId, cardId: number) => `${player}:${cardId}`;

function rectOf(element: Element | null | undefined): SpellEntryRect | null {
  if (!element || !('getBoundingClientRect' in element)) return null;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
}

function cardRectInSlot(slot: Element | null): SpellEntryRect | null {
  const slotRect = rectOf(slot);
  if (!slot || !slotRect) return null;
  const renderedCard = rectOf(slot.querySelector('.card-wrap'));
  if (renderedCard) return renderedCard;
  const width = slotRect.width * 0.686;
  return {
    left: slotRect.left + (slotRect.width - width) / 2,
    top: slotRect.top,
    width,
    height: slotRect.height,
  };
}

function handCardRect(index: number): SpellEntryRect | null {
  if (typeof document === 'undefined') return null;
  return rectOf(document.querySelector(`[data-testid="hand-card-${index}"] .card-wrap`));
}

function firstAvailableSpellSlot(game: GameState, player: PlayerId): number {
  const open = game.players[player].spells.findIndex((spell) => spell === null);
  return open >= 0 ? open : Math.floor(SPELL_SLOTS / 2);
}

/** Guarda a posição da carta antes de o motor removê-la da mão. */
export function prepareSpellEntry(action: GameAction, game: GameState): number | null {
  if (action.type !== 'play' || action.handIndices.length !== 1) return null;
  const handIndex = action.handIndices[0];
  const cardId = game.players.player.hand[handIndex];
  if (cardId === undefined) return null;

  const card = db.getCard(cardId);
  const faceDown = action.faceDown ?? false;
  if (card.kind === 'monster' || (card.kind !== 'magic' && !faceDown)) return null;

  const id = nextEntryId++;
  const plan: PreparedSpellEntry = {
    id,
    player: 'player',
    cardId,
    slot: firstAvailableSpellSlot(game, 'player'),
    faceDown,
    sourceRect: handCardRect(handIndex),
  };
  preparedEntries.push(plan);
  setTimeout(() => {
    const index = preparedEntries.findIndex((entry) => entry.id === id);
    if (index >= 0) preparedEntries.splice(index, 1);
  }, 5000);
  return id;
}

export function cancelPreparedSpellEntry(id: number | null): void {
  if (id === null) return;
  const index = preparedEntries.findIndex((entry) => entry.id === id);
  if (index >= 0) preparedEntries.splice(index, 1);
}

function takePreparedEntry(player: PlayerId, cardId: number): PreparedSpellEntry | undefined {
  const index = preparedEntries.findIndex((entry) => entry.player === player && entry.cardId === cardId);
  if (index < 0) return undefined;
  return preparedEntries.splice(index, 1)[0];
}

function opponentOrigin(player: PlayerId, target: SpellEntryRect): SpellEntryRect | null {
  if (typeof document === 'undefined') return null;
  const bar = rectOf(document.querySelector(`[data-testid="${player}-bar"]`));
  if (!bar) return null;
  const width = target.width * 0.66;
  const height = target.height * 0.66;
  return {
    left: bar.left + (bar.width - width) / 2,
    top: bar.top + (bar.height - height) / 2,
    width,
    height,
  };
}

function resolveEventDetails(
  event: Extract<GameEvent, { type: 'magic' | 'set-spell' }>,
  game: GameState,
  prev: GameState | null,
): { player: PlayerId; cardId: number; slot: number; faceDown: boolean; sourceRect: SpellEntryRect | null } | null {
  const player = event.player;
  if (event.type === 'set-spell') {
    const spell = game.players[player].spells[event.slot];
    const cardId = spell?.cardId ?? prev?.players[player].hand[0];
    if (cardId === undefined) return null;
    const plan = takePreparedEntry(player, cardId);
    return {
      player,
      cardId,
      slot: event.slot,
      faceDown: true,
      sourceRect: plan?.sourceRect ?? null,
    };
  }

  const cardId = event.cardId;
  const cameFromHand = prev?.players[player].hand.includes(cardId) ?? false;
  const plan = cameFromHand ? takePreparedEntry(player, cardId) : undefined;
  if (plan) {
    return {
      player,
      cardId,
      slot: plan.slot,
      faceDown: false,
      sourceRect: plan.sourceRect,
    };
  }
  if (!cameFromHand) {
    const setSlot = prev?.players[player].spells.findIndex((spell) => spell?.cardId === cardId && spell.faceDown) ?? -1;
    if (setSlot >= 0) {
      const slotElement = typeof document === 'undefined'
        ? null
        : document.querySelector(`[data-testid="${player}-spell-${setSlot}"]`);
      return {
        player,
        cardId,
        slot: setSlot,
        faceDown: false,
        sourceRect: cardRectInSlot(slotElement),
      };
    }
    return null;
  }

  if (!prev) return null;
  return {
    player,
    cardId,
    slot: firstAvailableSpellSlot(prev, player),
    faceDown: false,
    sourceRect: null,
  };
}

/** Anima a carta até o slot antes de liberar os efeitos visuais subsequentes do mesmo evento. */
export function beginSpellEntryForEvent(
  event: Extract<GameEvent, { type: 'magic' | 'set-spell' }>,
  game: GameState,
  prev: GameState | null,
): Promise<void> | null {
  if (typeof document === 'undefined') return null;
  const details = resolveEventDetails(event, game, prev);
  if (!details) return null;

  const key = eventKey(details.player, details.cardId);
  const existing = pendingEntries.get(key);
  if (existing) return existing;

  const targetElement = document.querySelector(`[data-testid="${details.player}-spell-${details.slot}"]`);
  const targetRect = cardRectInSlot(targetElement);
  if (!targetRect) return null;
  const sourceRect = details.sourceRect ?? opponentOrigin(details.player, targetRect);
  if (!sourceRect) return null;

  const id = nextEntryId++;
  const promise = new Promise<void>((resolve) => entryResolvers.set(id, resolve));
  pendingEntries.set(key, promise);
  entryKeys.set(id, key);
  useUiStore.getState().setSpellEntry({
    ...details,
    id,
    sourceRect,
    targetRect,
    phase: 'flying',
  });

  // Falha segura caso o componente visual não esteja montado (por exemplo, em um teste sem Arena).
  setTimeout(() => completeSpellEntry(id), 1800);
  return promise;
}

export function waitForSpellEntry(player: PlayerId, cardId: number): Promise<void> {
  return pendingEntries.get(eventKey(player, cardId)) ?? Promise.resolve();
}

/** Chamado quando a carta chega; mantém o card no espaço por um instante antes dos efeitos. */
export function completeSpellEntry(id: number): void {
  if (finishingEntries.has(id)) return;
  const entry = useUiStore.getState().spellEntry;
  if (!entry || entry.id !== id || entry.phase !== 'flying') return;
  finishingEntries.add(id);
  useUiStore.getState().setSpellEntry({ ...entry, phase: 'landed' });
  setTimeout(() => {
    const current = useUiStore.getState().spellEntry;
    if (current?.id === id) useUiStore.getState().clearSpellEntry();
    const resolve = entryResolvers.get(id);
    entryResolvers.delete(id);
    finishingEntries.delete(id);
    const key = entryKeys.get(id);
    if (key) pendingEntries.delete(key);
    entryKeys.delete(id);
    resolve?.();
  }, 280);
}
