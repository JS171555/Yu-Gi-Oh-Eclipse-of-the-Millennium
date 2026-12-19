import { db } from '../data/index.ts';
import { directAttackDamage, resolveBattle } from './battleRules';
import {
  MAGIC_EFFECTS,
  REVERSE_TRAP_ID,
  SWORDS_CARD_ID,
  SWORDS_TURNS,
  TRAP_EFFECTS,
  equipLevelsOf,
  isSupported,
  type MagicEffect,
  type TrapEffect,
} from './cardEffects';
import { prepareDecks } from './deckManager';
import { destroyMonsterAt, effectiveStats, firstFreeSlot, newPlayerZones } from './fieldEngine';
import { resolveChain, type ChainMonster, type ChainResult } from './fusionEngine';
import {
  applyDamage,
  applyHeal,
  checkExodia,
  drawToHandSize,
  finishTurn,
  isAttackBlocked,
  startTurn,
} from './turnManager';
import type { Card, GuardianStarName } from '../types/card';
import type { MonsterInstance, SpellSlot } from '../types/field';
import {
  RuleError,
  type ActionResult,
  type DuelStats,
  type GameAction,
  type GameEvent,
  type GameState,
  type Placement,
} from '../types/game';
import { otherPlayer, type PlayerId, type PlayerState } from '../types/player';
import { createRng } from '../utils/random';

export const STARTING_LP = 8000;
export const PLAYER_HAND_SIZE = 5;

function emptyStats(): DuelStats {
  return {
    turns: 0,
    fusions: 0,
    effectiveAttacks: 0,
    defensiveWins: 0,
    faceDownPlays: 0,
    equipMagics: 0,
    pureMagics: 0,
    trapsTriggered: 0,
  };
}

export interface NewGameOptions {
  seed: number;
  playerDeck: readonly number[];
  /** ID do duelista no banco original (1 = Simon Muran). */
  duelistId: number;
  playerName?: string;
  opponentDeck?: readonly number[];
  opponentName?: string;
}

/** Cria uma partida: decks de 40, mãos iniciais, 8000 LP, jogador começa no turno 1. */
export function createGame(opts: NewGameOptions): ActionResult {
  const rng = createRng(opts.seed);
  const duelist = db.getDuelist(opts.duelistId);
  const decks = prepareDecks(opts.playerDeck, opts.duelistId, rng, opts.opponentDeck);
  const base = (id: PlayerId, name: string, deck: number[], handSize: number): PlayerState => ({
    id,
    name,
    lp: STARTING_LP,
    deck,
    hand: [],
    graveyard: [],
    handSize,
    ...newPlayerZones(),
  });
  const state: GameState = {
    opponentId: opts.duelistId,
    rngSeed: rng.seed,
    rngDelta: rng.delta,
    turn: 1,
    active: 'player',
    phase: 'main',
    hasPlayed: false,
    hasActivatedSet: false,
    terrain: null,
    players: {
      player: base('player', opts.playerName ?? 'Jogador', decks.player, PLAYER_HAND_SIZE),
      opponent: base('opponent', opts.opponentName ?? duelist.name, decks.opponent, duelist.handSize),
    },
    stats: { player: emptyStats(), opponent: emptyStats() },
    winner: null,
    winReason: null,
    nextUid: 1,
  };
  const events: GameEvent[] = [];
  // Distribuição inicial: o oponente recebe a mão inteira; o jogador compra no início do turno 1.
  drawToHandSize(state, 'opponent', events);
  startTurn(state, events);
  return { state, events };
}

// ---------------------------------------------------------------------------
// Pré-visualização (usada pela interface e pela IA)
// ---------------------------------------------------------------------------

export interface PlayPreview {
  valid: boolean;
  reason?: string;
  chain?: ChainResult;
  /** A cadeia terminou sem monstro; a carta não-monstro final é jogada normalmente. */
  fallbackPlay?: boolean;
  /** Carta final resultante, que pode ser um monstro ou uma carta não-monstro suportada. */
  resultCardId?: number;
  /** A cadeia apenas equipou um monstro que já estava no campo. */
  inPlace?: boolean;
}

function chainStart(state: GameState, who: PlayerId, fieldSlot: number | undefined): ChainMonster | undefined | 'invalid' {
  if (fieldSlot === undefined) return undefined;
  const m = state.players[who].monsters[fieldSlot];
  if (!m) return 'invalid';
  return { cardId: m.cardId, equipLevels: m.equipLevels, equipCardIds: [...m.equipCardIds], curseLevels: m.curseLevels, isFusionResult: m.isFusionResult };
}

/**
 * Avalia uma cadeia de combinação só a partir de ids de cartas (sem GameState).
 * Usada pela interface (pré-visualização) e pela IA (que só conhece a própria mão).
 */
export function evaluateChain(
  ids: readonly number[],
  start?: ChainMonster,
  reverseEquip?: (equipId: number) => boolean,
): PlayPreview {
  if (ids.length === 0) return { valid: false, reason: 'Selecione ao menos uma carta' };
  for (const id of ids) {
    const card = db.getCard(id);
    if (!isSupported(card)) return { valid: false, reason: 'Carta não suportada' };
  }
  const first = db.getCard(ids[0] as number);
  if (ids.length === 1 && start && first.kind === 'equip' && !db.canEquip(start.cardId, first.id)) {
    return { valid: false, reason: 'Esse equipamento não pode ser usado nesse monstro' };
  }
  const chain = resolveChain(ids, equipLevelsOf, start, reverseEquip);
  const hasMultipleMaterials = ids.length > 1 || start !== undefined;
  const lastStep = chain.steps.at(-1);
  const failedFinalMonsterPair = lastStep?.kind === 'none'
    && db.getCard(lastStep.inputs[0]).kind === 'monster'
    && db.getCard(lastStep.inputs[1]).kind === 'monster';
  if (hasMultipleMaterials && failedFinalMonsterPair) {
    return {
      valid: true,
      reason: 'Combinação incompatível — as cartas anteriores serão descartadas e a última será jogada normalmente.',
      chain,
      fallbackPlay: true,
      resultCardId: ids.at(-1),
    };
  }
  const failedFinalNonMonsterPair = hasMultipleMaterials
    && lastStep?.kind === 'none'
    && chain.monster === null
    && chain.trailingCardId !== null;
  if (failedFinalNonMonsterPair) {
    return {
      valid: true,
      reason: 'Combinação incompatível — a primeira carta do par será descartada e a última será jogada normalmente.',
      chain,
      fallbackPlay: true,
      resultCardId: ids.at(-1),
    };
  }
  if (chain.monster === null) {
    if (chain.trailingCardId !== null && chain.steps.some((step) => step.kind === 'fusion')) {
      return { valid: true, chain, resultCardId: chain.trailingCardId };
    }
    return { valid: false, reason: 'A combinação não gera uma carta jogável', chain };
  }
  const inPlace =
    start !== undefined &&
    chain.monster.cardId === start.cardId &&
    chain.steps.every((s) => (s.kind === 'equip' || s.kind === 'none') && s.output === start.cardId);
  return { valid: true, chain, resultCardId: chain.monster.cardId, inPlace };
}

/** Resultado de combinar cartas da mão (e opcionalmente um monstro do campo), sem alterar o estado. */
export function previewChain(state: GameState, who: PlayerId, handIndices: readonly number[], fieldSlot?: number): PlayPreview {
  const hand = state.players[who].hand;
  if (handIndices.length === 0) return { valid: false, reason: 'Selecione ao menos uma carta' };
  if (new Set(handIndices).size !== handIndices.length) return { valid: false, reason: 'Carta repetida na seleção' };
  if (handIndices.some((i) => !Number.isInteger(i) || i < 0 || i >= hand.length)) {
    return { valid: false, reason: 'Índice de mão inválido' };
  }
  const start = chainStart(state, who, fieldSlot);
  if (start === 'invalid') return { valid: false, reason: 'Não há monstro nesse espaço do campo' };
  const ids = handIndices.map((i) => hand[i] as number);
  const cards = ids.map((id) => db.getCard(id));
  if (cards.some((card) => !isSupported(card))) return { valid: false, reason: 'Carta não suportada' };
  let reverseTraps = state.players[otherPlayer(who)].spells.filter(
    (slot) => slot?.faceDown && slot.cardId === REVERSE_TRAP_ID,
  ).length;
  const reverseEquip = () => {
    if (reverseTraps <= 0) return false;
    reverseTraps -= 1;
    return true;
  };
  return evaluateChain(ids, start, reverseEquip);
}

// ---------------------------------------------------------------------------
// Helpers internos
// ---------------------------------------------------------------------------

function newMonster(state: GameState, cm: ChainMonster, pl: Required<Pick<Placement, 'position' | 'faceDown'>> & { star: GuardianStarName }): MonsterInstance {
  return {
    uid: state.nextUid++,
    cardId: cm.cardId,
    faceDown: pl.faceDown,
    position: pl.position,
    star: pl.star,
    equipLevels: cm.equipLevels,
    equipCardIds: [...cm.equipCardIds],
    curseLevels: cm.curseLevels,
    isFusionResult: cm.isFusionResult ?? false,
    hasAttacked: false,
  };
}

function resolvePlacement(card: Card, pl: Placement | undefined): Required<Pick<Placement, 'position' | 'faceDown'>> & { star: GuardianStarName } {
  const stars = card.stars;
  if (!stars) throw new RuleError('Carta sem estrelas guardiãs');
  const star = pl?.star ?? stars[0];
  if (!stars.includes(star)) throw new RuleError(`${card.name} não possui a estrela ${star}`);
  const faceDown = pl?.faceDown ?? false;
  return { faceDown, position: pl?.position ?? (faceDown ? 'defense' : 'attack'), star };
}

function assertMainPhase(state: GameState): void {
  if (state.winner) throw new RuleError('A partida já terminou');
  if (state.phase !== 'main') throw new RuleError('Só é possível jogar cartas na fase principal');
}

function assertCanPlay(state: GameState): void {
  assertMainPhase(state);
  if (state.hasPlayed) throw new RuleError('Já jogou uma carta neste turno');
}

function assertCanActivateSet(state: GameState): void {
  assertMainPhase(state);
}

function destroyList(state: GameState, who: PlayerId, slots: number[], events: GameEvent[]): void {
  for (const slot of slots) {
    const cardId = destroyMonsterAt(state, who, slot);
    if (cardId !== null) events.push({ type: 'destroyed', player: who, slot, cardId });
  }
}

function slotsWhere(p: PlayerState, pred: (m: MonsterInstance) => boolean): number[] {
  const out: number[] = [];
  p.monsters.forEach((m, i) => {
    if (m && pred(m)) out.push(i);
  });
  return out;
}

function flipUp(state: GameState, who: PlayerId, events: GameEvent[]): void {
  state.players[who].monsters.forEach((m, slot) => {
    if (m?.faceDown) {
      m.faceDown = false;
      events.push({ type: 'flip', player: who, slot, cardId: m.cardId });
    }
  });
}

function consumeSetTrap(
  state: GameState,
  owner: PlayerId,
  matches: (effect: TrapEffect) => boolean,
  onConsumed?: (slot: number, cardId: number) => void,
): number | null {
  const player = state.players[owner];
  const slotIndex = player.spells.findIndex((slot) => {
    if (!slot?.faceDown) return false;
    const effect = TRAP_EFFECTS[slot.cardId];
    return effect !== undefined && matches(effect);
  });
  if (slotIndex < 0) return null;
  const cardId = (player.spells[slotIndex] as SpellSlot).cardId;
  player.spells[slotIndex] = null;
  player.graveyard.push(cardId);
  state.stats[owner].trapsTriggered += 1;
  onConsumed?.(slotIndex, cardId);
  return cardId;
}

function consumeChainReverseTraps(state: GameState, who: PlayerId, chain: ChainResult): void {
  const equipCount = chain.steps.filter((step) => step.kind === 'equip').length;
  for (let i = 0; i < equipCount; i++) {
    if (consumeSetTrap(state, otherPlayer(who), (effect) => effect.kind === 'reverse-equip') === null) break;
  }
}

function resolveAttackTrap(
  state: GameState,
  owner: PlayerId,
  attacker: MonsterInstance,
  events: GameEvent[],
): 'destroy' | 'cancel' | null {
  const atk = effectiveStats(attacker, state.terrain).atk;
  let result: 'destroy' | 'cancel' | null = null;
  const consumed = consumeSetTrap(state, owner, (effect) => {
    if (effect.kind === 'cancel-attack') {
      result = 'cancel';
      return true;
    }
    if (effect.kind === 'destroy-attacker' && (effect.maxAtk === undefined || atk <= effect.maxAtk)) {
      result = 'destroy';
      return true;
    }
    return false;
  }, (slot, cardId) => {
    // Só a Fake Trap ganha apresentação própria; as demais armadilhas seguem como antes.
    if (result === 'cancel') events.push({ type: 'trap', player: owner, slot, cardId, effect: 'cancel-attack' });
  });
  return consumed === null ? null : result;
}

function resolveMagic(state: GameState, who: PlayerId, cardId: number, effect: MagicEffect, events: GameEvent[]): void {
  const foe = otherPlayer(who);
  const me = state.players[who];
  const opp = state.players[foe];
  events.push({ type: 'magic', player: who, cardId });
  switch (effect.kind) {
    case 'damage': {
      const reflected = consumeSetTrap(state, foe, (trap) => trap.kind === 'reflect-damage') !== null;
      applyDamage(state, reflected ? who : foe, effect.amount, events);
      break;
    }
    case 'heal': {
      const reversed = consumeSetTrap(state, foe, (trap) => trap.kind === 'reverse-heal') !== null;
      if (reversed) applyDamage(state, who, effect.amount, events);
      else applyHeal(state, who, effect.amount, events);
      break;
    }
    case 'raigeki':
      destroyList(state, foe, slotsWhere(opp, () => true), events);
      break;
    case 'dark-hole':
      destroyList(state, who, slotsWhere(me, () => true), events);
      destroyList(state, foe, slotsWhere(opp, () => true), events);
      break;
    case 'destroy-type': {
      const match = (m: MonsterInstance) => effect.types.includes(db.getCard(m.cardId).type);
      destroyList(state, foe, slotsWhere(opp, match), events);
      if (effect.side === 'both') destroyList(state, who, slotsWhere(me, match), events);
      break;
    }
    case 'destroy-atk-min':
      destroyList(state, foe, slotsWhere(opp, (m) => effectiveStats(m, state.terrain).atk >= effect.min), events);
      break;
    case 'terrain':
      state.terrain = effect.terrain;
      events.push({ type: 'terrain', terrain: effect.terrain });
      break;
    case 'stop-defense':
      opp.monsters.forEach((m, slot) => {
        if (m && m.position === 'defense') {
          m.position = 'attack';
          m.faceDown = false;
          events.push({ type: 'position', player: foe, slot, position: 'attack', faceDown: false });
        }
      });
      break;
    case 'swords':
      flipUp(state, foe, events);
      break;
    case 'reveal-all':
      flipUp(state, who, events);
      flipUp(state, foe, events);
      break;
    case 'feather-duster':
      opp.spells.forEach((s, i) => {
        if (s) {
          opp.graveyard.push(s.cardId);
          opp.spells[i] = null;
        }
      });
      opp.monsters.forEach((monster) => {
        if (!monster || monster.equipCardIds.length === 0) return;
        opp.graveyard.push(...monster.equipCardIds);
        monster.equipCardIds = [];
        monster.equipLevels = 0;
      });
      break;
    case 'shadow-spell':
      for (const m of opp.monsters) if (m) m.curseLevels += 2;
      break;
    case 'cursebreaker':
      for (const p of [me, opp]) for (const m of p.monsters) if (m) m.curseLevels = 0;
      break;
  }
}

function canonicalSpellSlot(state: GameState, cardId: number, faceDown: boolean, isFusionResult = false): SpellSlot {
  return {
    uid: state.nextUid++,
    cardId,
    ...(isFusionResult ? { isFusionResult: true } : {}),
    faceDown,
    turnsLeft: cardId === SWORDS_CARD_ID && !faceDown ? SWORDS_TURNS : null,
  };
}

function summonRitual(state: GameState, who: PlayerId, ritualId: number, placement: Placement | undefined, events: GameEvent[]): void {
  const info = db.getRitual(ritualId);
  if (!info) throw new RuleError('Ritual desconhecido');
  const p = state.players[who];
  const used: number[] = [];
  for (const mat of info.materials) {
    const slot = p.monsters.findIndex((m, i) => m !== null && !m.faceDown && m.cardId === mat && !used.includes(i));
    if (slot < 0) throw new RuleError('Os monstros exigidos pelo ritual não estão virados para cima no seu campo');
    used.push(slot);
  }
  const result = db.getCard(info.result);
  const pl = resolvePlacement(result, placement);
  destroyList(state, who, used, events);
  const slot = placement?.slot ?? firstFreeSlot(p.monsters);
  if (slot < 0 || p.monsters[slot] !== null) throw new RuleError('Sem espaço de monstro para o ritual');
  p.monsters[slot] = newMonster(state, { cardId: info.result, equipLevels: 0, equipCardIds: [], curseLevels: 0 }, pl);
  events.push({ type: 'ritual', player: who, ritualId, resultId: info.result });
  events.push({ type: 'summon', player: who, cardId: info.result, slot, faceDown: pl.faceDown, position: pl.position });
}

function assertRitualPlayable(state: GameState, who: PlayerId, ritualId: number): void {
  const info = db.getRitual(ritualId);
  if (!info) throw new RuleError('Ritual desconhecido');
  const p = state.players[who];
  const used: number[] = [];
  for (const mat of info.materials) {
    const slot = p.monsters.findIndex((m, i) => m !== null && !m.faceDown && m.cardId === mat && !used.includes(i));
    if (slot < 0) throw new RuleError('Os monstros exigidos pelo ritual não estão virados para cima no seu campo');
    used.push(slot);
  }
}

function playEquipOnField(state: GameState, who: PlayerId, equipId: number, slot: number, events: GameEvent[]): void {
  const m = state.players[who].monsters[slot];
  if (!m) throw new RuleError('Não há monstro nesse espaço do campo');
  if (!db.canEquip(m.cardId, equipId)) throw new RuleError('Esse equipamento não pode ser usado nesse monstro');
  const reversed = consumeSetTrap(state, otherPlayer(who), (effect) => effect.kind === 'reverse-equip') !== null;
  m.equipLevels += (reversed ? -1 : 1) * equipLevelsOf(equipId);
  m.equipCardIds.push(equipId);
  events.push({ type: 'equip', player: who, equipId, slot });
}

// ---------------------------------------------------------------------------
// Ações
// ---------------------------------------------------------------------------

function doPlay(state: GameState, who: PlayerId, a: Extract<GameAction, { type: 'play' }>, events: GameEvent[], isFusionResult = false): void {
  assertCanPlay(state);
  const p = state.players[who];
  const hand = p.hand;
  if (a.handIndices.length === 0) throw new RuleError('Selecione ao menos uma carta');
  if (new Set(a.handIndices).size !== a.handIndices.length) throw new RuleError('Carta repetida na seleção');
  if (a.handIndices.some((i) => !Number.isInteger(i) || i < 0 || i >= hand.length)) throw new RuleError('Índice de mão inválido');
  const ids = a.handIndices.map((i) => hand[i] as number);
  const first = db.getCard(ids[0] as number);

  const removeFromHand = (exceptIndex?: number) => {
    [...a.handIndices].filter((i) => i !== exceptIndex).sort((x, y) => y - x).forEach((i) => hand.splice(i, 1));
  };

  // Carta única que não é monstro: mágica, ritual ou equip sem cadeia.
  if (ids.length === 1 && first.kind !== 'monster' && !(first.kind === 'equip' && a.fieldSlot !== undefined)) {
    if (!isSupported(first)) throw new RuleError(`${first.name} não é suportada pelo motor`);
    const faceDown = a.faceDown ?? false;
    if (first.kind === 'equip' && !faceDown) throw new RuleError('O equipamento precisa de um monstro alvo ou ser colocado virado para baixo');
    const slotIdx = firstFreeSlot(p.spells);
    if (faceDown || first.id === SWORDS_CARD_ID) {
      if (slotIdx < 0) throw new RuleError('Não há espaço livre para cartas de mágica');
    }
    if (faceDown) {
      removeFromHand();
      p.spells[slotIdx] = canonicalSpellSlot(state, first.id, true, isFusionResult);
      state.stats[who].faceDownPlays += 1;
      events.push({ type: 'set-spell', player: who, slot: slotIdx });
    } else if (first.kind === 'ritual') {
      assertRitualPlayable(state, who, first.id);
      removeFromHand();
      p.graveyard.push(first.id);
      summonRitual(state, who, first.id, a.placement, events);
    } else {
      const effect = MAGIC_EFFECTS[first.id] as MagicEffect;
      removeFromHand();
      state.stats[who].pureMagics += 1;
      if (first.id === SWORDS_CARD_ID) p.spells[slotIdx] = canonicalSpellSlot(state, first.id, false, isFusionResult);
      else p.graveyard.push(first.id);
      resolveMagic(state, who, first.id, effect, events);
    }
    state.hasPlayed = true;
    return;
  }

  // Cadeia de fusão / equip em monstro
  const preview = previewChain(state, who, a.handIndices, a.fieldSlot);
  if (preview.fallbackPlay) {
    if (preview.chain) consumeChainReverseTraps(state, who, preview.chain);
    const fieldMaterial = a.fieldSlot === undefined ? null : p.monsters[a.fieldSlot];
    const lastHandIndex = a.handIndices[a.handIndices.length - 1];
    const discardedIds = ids.slice(0, -1);
    removeFromHand(lastHandIndex);
    p.graveyard.push(...discardedIds);
    if (fieldMaterial && a.fieldSlot !== undefined) {
      p.graveyard.push(fieldMaterial.cardId, ...fieldMaterial.equipCardIds);
      p.monsters[a.fieldSlot] = null;
    }
    events.push({
      type: 'fusion-failed',
      player: who,
      inputs: fieldMaterial ? [fieldMaterial.cardId, ...ids] : [...ids],
      ...(fieldMaterial && a.fieldSlot !== undefined ? { fieldSlot: a.fieldSlot } : {}),
    });
    const newLastIndex = lastHandIndex - a.handIndices.slice(0, -1).filter((index) => index < lastHandIndex).length;
    doPlay(state, who, {
      ...a,
      handIndices: [newLastIndex],
      fieldSlot: undefined,
      ...(db.getCard(ids.at(-1) as number).kind === 'equip' && a.faceDown === undefined ? { faceDown: true } : {}),
    }, events);
    return;
  }
  if (!preview.valid || !preview.chain) throw new RuleError(preview.reason ?? 'Jogada inválida');
  const chain = preview.chain;
  consumeChainReverseTraps(state, who, chain);
  // Cada animação de fusão/equipamento conta uma vez, inclusive em cadeias longas.
  const fusionSteps = chain.steps.filter((step) => step.kind === 'fusion').length;
  const equipSteps = chain.steps.filter((step) => step.kind === 'equip').length;
  state.stats[who].fusions += fusionSteps;
  state.stats[who].equipMagics += equipSteps;
  if (!chain.monster) {
    const resultId = chain.trailingCardId;
    if (resultId === null || !chain.steps.some((step) => step.kind === 'fusion')) {
      throw new RuleError(preview.reason ?? 'Jogada inválida');
    }
    const resultCard = db.getCard(resultId);
    if (!isSupported(resultCard)) throw new RuleError(`${resultCard.name} não é suportada pelo motor`);

    const consumed = ids.slice();
    const oldFieldMonster = a.fieldSlot === undefined ? null : p.monsters[a.fieldSlot];
    if (oldFieldMonster && a.fieldSlot !== undefined) {
      consumed.push(oldFieldMonster.cardId, ...oldFieldMonster.equipCardIds);
      p.monsters[a.fieldSlot] = null;
    }
    removeFromHand();
    p.graveyard.push(...consumed);
    events.push({ type: 'fusion', player: who, steps: chain.steps, resultId });
    p.hand.push(resultId);
    const generatedIndex = p.hand.length - 1;
    doPlay(state, who, {
      type: 'play',
      handIndices: [generatedIndex],
      ...(resultCard.kind === 'equip' || resultCard.kind === 'ritual' ? { faceDown: true } : {}),
    }, events, true);
    return;
  }
  const cm: ChainMonster = chain.monster;
  const resultCard = db.getCard(cm.cardId);

  if (preview.inPlace && a.fieldSlot !== undefined) {
    const target = p.monsters[a.fieldSlot] as MonsterInstance;
    removeFromHand();
    target.equipLevels = cm.equipLevels;
    target.equipCardIds = [...cm.equipCardIds];
    p.graveyard.push(...chain.discarded);
    for (const s of chain.steps) if (s.kind === 'equip') events.push({ type: 'equip', player: who, equipId: s.inputs[1], slot: a.fieldSlot });
    state.hasPlayed = true;
    return;
  }

  const pl = resolvePlacement(resultCard, a.placement);
  let slot: number;
  if (a.fieldSlot !== undefined) {
    slot = a.fieldSlot;
  } else {
    slot = a.placement?.slot ?? firstFreeSlot(p.monsters);
    if (slot < 0) throw new RuleError('Não há espaço livre para monstros');
    if (p.monsters[slot] !== null) throw new RuleError('Esse espaço de monstro está ocupado');
  }
  // Consome as cartas: as da mão (exceto o monstro final, se ele é uma delas) vão ao cemitério.
  const consumed = ids.slice();
  const oldFieldMonster = a.fieldSlot !== undefined ? p.monsters[a.fieldSlot] : null;
  if (oldFieldMonster) {
    consumed.push(oldFieldMonster.cardId, ...oldFieldMonster.equipCardIds);
    p.monsters[a.fieldSlot as number] = null;
  }
  const keepIdx = consumed.indexOf(cm.cardId);
  if (keepIdx >= 0 && chain.steps.every((s) => s.kind !== 'fusion')) consumed.splice(keepIdx, 1);
  // Equips acumulados na cadeia permanecem no monstro e não vão ao cemitério.
  for (const eq of cm.equipCardIds) {
    const i = consumed.indexOf(eq);
    if (i >= 0) consumed.splice(i, 1);
  }
  removeFromHand();
  p.graveyard.push(...consumed);

  if (pl.faceDown) state.stats[who].faceDownPlays += 1;
  const m = newMonster(state, cm, pl);
  p.monsters[slot] = m;
  if (chain.steps.some((s) => s.kind === 'fusion')) {
    events.push({ type: 'fusion', player: who, steps: chain.steps, resultId: cm.cardId });
  }
  events.push({ type: 'summon', player: who, cardId: cm.cardId, slot, faceDown: m.faceDown, position: m.position });
  state.hasPlayed = true;
}

function doActivateSet(state: GameState, who: PlayerId, a: Extract<GameAction, { type: 'activateSet' }>, events: GameEvent[]): void {
  assertCanActivateSet(state);
  const p = state.players[who];
  const slot = p.spells[a.spellSlot];
  if (!slot || !slot.faceDown) throw new RuleError('Não há carta virada para baixo nesse espaço');
  const card = db.getCard(slot.cardId);
  if (card.kind === 'equip') {
    if (a.targetSlot === undefined) throw new RuleError('Escolha o monstro que receberá o equipamento');
    playEquipOnField(state, who, card.id, a.targetSlot, events);
    state.stats[who].equipMagics += 1;
    p.spells[a.spellSlot] = null;
  } else if (card.kind === 'ritual') {
    assertRitualPlayable(state, who, card.id);
    p.spells[a.spellSlot] = null;
    p.graveyard.push(card.id);
    summonRitual(state, who, card.id, a.placement, events);
  } else {
    const effect = MAGIC_EFFECTS[card.id];
    if (!effect) throw new RuleError(`${card.name} não é suportada pelo motor`);
    state.stats[who].pureMagics += 1;
    if (card.id === SWORDS_CARD_ID) {
      slot.faceDown = false;
      slot.turnsLeft = SWORDS_TURNS;
    } else {
      p.spells[a.spellSlot] = null;
      p.graveyard.push(card.id);
    }
    resolveMagic(state, who, card.id, effect, events);
  }
  state.hasActivatedSet = true;
}

function doSetPosition(state: GameState, who: PlayerId, a: Extract<GameAction, { type: 'setPosition' }>, events: GameEvent[]): void {
  if (state.winner) throw new RuleError('A partida já terminou');
  const m = state.players[who].monsters[a.slot];
  if (!m) throw new RuleError('Não há monstro nesse espaço');
  if (m.hasAttacked) throw new RuleError('Esse monstro já atacou; a posição está travada neste turno');
  if (!m.faceDown && m.position === a.position) throw new RuleError('O monstro já está nessa posição');
  // Mudar entre ataque e defesa preserva a face; só uma faceDown explícita altera esse estado.
  m.faceDown = a.faceDown ?? m.faceDown;
  m.position = a.position;
  events.push({ type: 'position', player: who, slot: a.slot, position: a.position, faceDown: m.faceDown });
}

/** Valida apenas se o jogador pode declarar um ataque, sem inspecionar seu alvo. */
export function attackBlockReason(state: GameState, who: PlayerId, slot: number): string | null {
  if (state.winner) return 'A partida já terminou';
  if (state.turn === 1) return 'Não é possível atacar no primeiro turno da partida';
  if (isAttackBlocked(state, who)) return 'Swords of Revealing Light impede seus ataques';
  const attacker = state.players[who].monsters[slot];
  if (!attacker) return 'Não há monstro atacante nesse espaço';
  if (attacker.hasAttacked) return 'Esse monstro já atacou neste turno';
  return null;
}

function doAttack(state: GameState, who: PlayerId, a: Extract<GameAction, { type: 'attack' }>, events: GameEvent[]): void {
  const blockReason = attackBlockReason(state, who, a.attackerSlot);
  if (blockReason) throw new RuleError(blockReason);
  const foe = otherPlayer(who);
  const attacker = state.players[who].monsters[a.attackerSlot];
  if (!attacker) throw new RuleError('Não há monstro atacante nesse espaço');
  const oppMonsters = state.players[foe].monsters;
  const hasTargets = oppMonsters.some((m) => m !== null);

  state.phase = 'battle';
  if (attacker.position !== 'attack' || attacker.faceDown) {
    attacker.position = 'attack';
    attacker.faceDown = false;
    events.push({ type: 'position', player: who, slot: a.attackerSlot, position: 'attack', faceDown: false });
  }
  attacker.hasAttacked = true;
  events.push({ type: 'attack', attacker: who, attackerSlot: a.attackerSlot, target: a.target });

  if (a.target === 'direct') {
    if (hasTargets) throw new RuleError('Há monstros defendendo: ataque direto não é permitido');
    const trap = resolveAttackTrap(state, foe, attacker, events);
    if (trap === 'destroy') {
      destroyList(state, who, [a.attackerSlot], events);
      return;
    }
    if (trap === 'cancel') return;
    applyDamage(state, foe, directAttackDamage(attacker, state.terrain), events);
    return;
  }
  const defender = oppMonsters[a.target];
  if (!defender) throw new RuleError('Não há monstro alvo nesse espaço');
  const trap = resolveAttackTrap(state, foe, attacker, events);
  if (trap === 'destroy') {
    destroyList(state, who, [a.attackerSlot], events);
    return;
  }
  if (trap === 'cancel') return;
  if (defender.faceDown) {
    defender.faceDown = false;
    events.push({ type: 'flip', player: foe, slot: a.target, cardId: defender.cardId });
  }
  const defenderWasAttack = defender.position === 'attack';
  const defenderWasDefense = defender.position === 'defense';
  const outcome = resolveBattle(attacker, defender, state.terrain);
  if (outcome.defenderDestroyed && defenderWasAttack) state.stats[who].effectiveAttacks += 1;
  if (defenderWasDefense && !outcome.defenderDestroyed) state.stats[foe].defensiveWins += 1;
  if (outcome.defenderDestroyed) destroyList(state, foe, [a.target], events);
  if (outcome.attackerDestroyed) destroyList(state, who, [a.attackerSlot], events);
  applyDamage(state, foe, outcome.damageToDefender, events);
  applyDamage(state, who, outcome.damageToAttacker, events);
}

/** Valida e executa uma ação para o jogador ativo, devolvendo um novo estado (o original não é alterado). */
export function applyAction(state: GameState, action: GameAction): ActionResult {
  if (state.winner) throw new RuleError('A partida já terminou');
  const next = structuredClone(state);
  const events: GameEvent[] = [];
  const who = next.active;
  switch (action.type) {
    case 'play':
      doPlay(next, who, action, events);
      break;
    case 'activateSet':
      doActivateSet(next, who, action, events);
      break;
    case 'setPosition':
      doSetPosition(next, who, action, events);
      break;
    case 'attack':
      doAttack(next, who, action, events);
      break;
    case 'endTurn':
      finishTurn(next, events);
      break;
  }
  if (!next.winner && action.type !== 'endTurn') checkExodia(next, events);
  return { state: next, events };
}

/** Executa a ação ou devolve a mensagem de erro (para feedback visual de ações inválidas). */
export function tryAction(state: GameState, action: GameAction): { ok: true; result: ActionResult } | { ok: false; error: string } {
  try {
    return { ok: true, result: applyAction(state, action) };
  } catch (e) {
    if (e instanceof RuleError) return { ok: false, error: e.message };
    throw e;
  }
}
