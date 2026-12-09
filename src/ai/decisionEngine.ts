import { db } from '../data';
import { EXODIA_PIECES, MAGIC_EFFECTS, isSupported } from '../engine/cardEffects';
import { evaluateChain } from '../engine/gameEngine';
import { effectiveStats } from '../engine/fieldEngine';
import type { ChainMonster } from '../engine/fusionEngine';
import type { GameAction, Placement } from '../types/game';
import type { MonsterInstance } from '../types/field';
import type { Observation } from './observation';
import {
  attackValue,
  choosePlacement,
  foeMaxVisibleAtk,
  magicScore,
  monsterValue,
  rawCardValue,
  statValue,
} from './strategy';

interface Candidate {
  action: GameAction;
  score: number;
}

/** Limite de tamanho das cadeias avaliadas, conforme o tamanho da mão (evita explosão combinatória). */
function maxChainLength(handSize: number): number {
  if (handSize <= 5) return 5;
  if (handSize <= 8) return 4;
  return 3;
}

const MAX_SEQUENCES = 30_000;

function toChainStart(m: MonsterInstance): ChainMonster {
  return { cardId: m.cardId, equipLevels: m.equipLevels, equipCardIds: [...m.equipCardIds], curseLevels: m.curseLevels };
}

/** Peças de Exodia são preservadas quando a mão já tem 2 ou mais. */
function protectedCards(hand: readonly number[]): Set<number> {
  const owned = EXODIA_PIECES.filter((p) => hand.includes(p));
  return new Set(owned.length >= 2 ? owned : []);
}

/** Todas as jogadas de monstro/fusão/equip avaliadas, com pontuação. */
function chainCandidates(obs: Observation): Candidate[] {
  const hand = obs.self.hand;
  const keep = protectedCards(hand);
  const eligible = hand
    .map((id, index) => ({ id, index }))
    .filter(({ id }) => {
      const c = db.getCard(id);
      return (c.kind === 'monster' || c.kind === 'equip') && isSupported(c) && !keep.has(id);
    });
  const hasFreeSlot = obs.self.monsters.some((m) => m === null);
  const maxLen = maxChainLength(hand.length);
  const starts: (number | undefined)[] = [undefined];
  obs.self.monsters.forEach((m, slot) => {
    if (m) starts.push(slot);
  });

  const out: Candidate[] = [];
  const seen = new Set<string>();
  let count = 0;

  const consider = (indices: number[]) => {
    const ids = indices.map((i) => hand[i] as number);
    for (const fieldSlot of starts) {
      if (fieldSlot === undefined && !hasFreeSlot) continue;
      const key = `${fieldSlot ?? -1}:${ids.join(',')}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const own = fieldSlot !== undefined ? (obs.self.monsters[fieldSlot] as MonsterInstance) : undefined;
      const preview = evaluateChain(ids, own ? toChainStart(own) : undefined);
      if (!preview.valid || !preview.chain?.monster) continue;
      const cm = preview.chain.monster;
      const handCost = 0.1 * ids.reduce((s, id) => s + rawCardValue(db.getCard(id)), 0);

      if (preview.inPlace && own) {
        const before = monsterValue(own, obs.terrain);
        const after = monsterValue({ cardId: cm.cardId, equipLevels: cm.equipLevels, curseLevels: cm.curseLevels }, obs.terrain);
        const score = after - before - handCost;
        if (after - before <= 0) continue;
        out.push({ action: { type: 'play', handIndices: indices, fieldSlot }, score });
        continue;
      }
      const stats = effectiveStats(cm, obs.terrain);
      let score = statValue(stats.atk, stats.def);
      if (own) score -= monsterValue(own, obs.terrain);
      if (ids.length > 1 || own) score -= handCost;
      if (stats.atk > foeMaxVisibleAtk(obs)) score += 300;
      const placement: Placement = choosePlacement(obs, cm);
      out.push({ action: { type: 'play', handIndices: indices, fieldSlot, placement }, score });
    }
  };

  const dfs = (path: number[]) => {
    if (count >= MAX_SEQUENCES) return;
    if (path.length > 0) {
      count++;
      consider(path);
    }
    if (path.length >= maxLen) return;
    for (const { index } of eligible) {
      if (!path.includes(index)) dfs([...path, index]);
    }
  };
  dfs([]);
  return out;
}

/** Mágicas e rituais jogáveis (cartas únicas). */
function singleCardCandidates(obs: Observation): Candidate[] {
  const out: Candidate[] = [];
  const seenIds = new Set<number>();
  obs.self.hand.forEach((id, index) => {
    if (seenIds.has(id)) return;
    seenIds.add(id);
    const card = db.getCard(id);
    if (card.kind === 'trap') {
      if (isSupported(card)) {
        out.push({ action: { type: 'play', handIndices: [index], faceDown: true }, score: Number.EPSILON });
      }
    } else if (card.kind === 'magic') {
      const effect = MAGIC_EFFECTS[id];
      if (!effect) return;
      const score = magicScore(obs, effect, id);
      if (score !== null) out.push({ action: { type: 'play', handIndices: [index] }, score });
    } else if (card.kind === 'ritual') {
      const info = db.getRitual(id);
      if (!info) return;
      const used: number[] = [];
      for (const mat of info.materials) {
        const slot = obs.self.monsters.findIndex((m, i) => m !== null && !m.faceDown && m.cardId === mat && !used.includes(i));
        if (slot < 0) return;
        used.push(slot);
      }
      const cm = { cardId: info.result, equipLevels: 0, curseLevels: 0 };
      const gain =
        monsterValue(cm, obs.terrain) -
        used.reduce((s, slot) => s + monsterValue(obs.self.monsters[slot] as MonsterInstance, obs.terrain), 0);
      if (gain > 0) out.push({ action: { type: 'play', handIndices: [index], placement: choosePlacement(obs, cm) }, score: gain });
    }
  });
  return out;
}

/** Melhor jogada de cartas, ou null se não houver nenhuma útil. */
export function decidePlay(obs: Observation): GameAction | null {
  const all = [...chainCandidates(obs), ...singleCardCandidates(obs)];
  let best: Candidate | null = null;
  for (const c of all) if (c.score > 0 && (best === null || c.score > best.score)) best = c;
  return best ? best.action : null;
}

type AttackTarget = number | 'direct';

/** Melhor ataque disponível (valor esperado > 0), ou null. */
export function decideAttack(obs: Observation): { attackerSlot: number; target: AttackTarget; value: number } | null {
  if (!obs.attacksAllowed) return null;
  let best: { attackerSlot: number; target: AttackTarget; value: number } | null = null;
  obs.self.monsters.forEach((m, attackerSlot) => {
    if (!m || m.hasAttacked) return;
    const options: { target: AttackTarget; value: number }[] = [];
    if (obs.foe.monsters.length === 0) {
      options.push({ target: 'direct', value: attackValue(obs, m, { kind: 'direct' }) });
    } else {
      for (const f of obs.foe.monsters) {
        const value = f.hidden
          ? attackValue(obs, m, { kind: 'hidden' })
          : attackValue(obs, m, { kind: 'visible', monster: f.monster });
        options.push({ target: f.slot, value });
      }
    }
    for (const o of options) if (o.value > 0 && (best === null || o.value > best.value)) best = { attackerSlot, ...o };
  });
  return best;
}

/** Posição desejada de um monstro que não vai atacar: defende se há ameaça maior que seu ATK. */
function desiredPosition(obs: Observation, m: MonsterInstance): 'attack' | 'defense' {
  const stats = effectiveStats(m, obs.terrain);
  const threat = foeMaxVisibleAtk(obs);
  return threat > stats.atk && stats.def >= stats.atk ? 'defense' : m.position;
}

/**
 * Próxima ação da IA, decidida só pela observação. É idempotente: chamar de novo
 * após executar a ação devolve o passo seguinte, até `endTurn`.
 */
export function decideNextAction(obs: Observation): GameAction {
  if (obs.phase === 'main' && !obs.hasPlayed) {
    const play = decidePlay(obs);
    if (play) return play;
  }
  // Ajusta a posição dos monstros que não têm ataque vantajoso.
  const attack = decideAttack(obs);
  if (obs.phase !== 'ended') {
    for (let slot = 0; slot < obs.self.monsters.length; slot++) {
      const m = obs.self.monsters[slot];
      if (!m || m.hasAttacked || m.faceDown) continue;
      if (obs.attacksAllowed && attack && attack.attackerSlot === slot) continue;
      const want = desiredPosition(obs, m);
      if (want !== m.position) return { type: 'setPosition', slot, position: want };
    }
  }
  if (attack) return { type: 'attack', attackerSlot: attack.attackerSlot, target: attack.target };
  return { type: 'endTurn' };
}
