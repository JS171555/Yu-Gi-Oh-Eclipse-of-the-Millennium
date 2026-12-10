import { db } from '../data';
import { EXODIA_PIECES, MAGIC_EFFECTS, isSupported, type MagicEffect } from '../engine/cardEffects';
import { evaluateChain } from '../engine/gameEngine';
import { effectiveStats } from '../engine/fieldEngine';
import { resolveBattle } from '../engine/battleRules';
import type { ChainMonster } from '../engine/fusionEngine';
import type { GameAction, Placement } from '../types/game';
import type { MonsterInstance } from '../types/field';
import type { Observation } from './observation';
import {
  choosePlacement,
  foeMaxVisibleAtk,
  hiddenDefenseGuess,
  magicScore,
  monsterValue,
  placedMonsterValue,
  rawCardValue,
  trapRisk,
} from './strategy';

interface Candidate {
  action: GameAction;
  score: number;
  /** Estado estimado depois da jogada, para planejar os ataques que ela habilita. */
  after?: Observation;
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

function cloneObservation(obs: Observation): Observation {
  return {
    ...obs,
    self: { ...obs.self, hand: [...obs.self.hand], monsters: [...obs.self.monsters], spells: [...obs.self.spells] },
    foe: { ...obs.foe, monsters: [...obs.foe.monsters], spells: [...obs.foe.spells] },
  };
}

function summonAfter(
  obs: Observation,
  handIndices: readonly number[],
  cm: ChainMonster,
  placement: Placement,
  fieldSlot?: number,
): Observation {
  const next = cloneObservation(obs);
  const hand = [...next.self.hand];
  for (const i of [...handIndices].sort((a, b) => b - a)) hand.splice(i, 1);
  next.self.hand = hand;
  const monsters = [...next.self.monsters];
  const slot = fieldSlot ?? monsters.findIndex((m) => m === null);
  if (slot >= 0) monsters[slot] = simulatedMonster(cm, placement);
  next.self.monsters = monsters;
  return next;
}

function simulatedMonster(cm: ChainMonster, placement: Placement): MonsterInstance {
  const card = db.getCard(cm.cardId);
  return {
    uid: -1,
    cardId: cm.cardId,
    faceDown: placement.faceDown,
    position: placement.position,
    star: placement.star ?? card.stars?.[0] ?? 'Sun',
    equipLevels: cm.equipLevels,
    equipCardIds: [...(cm.equipCardIds ?? [])],
    curseLevels: cm.curseLevels ?? 0,
    hasAttacked: false,
  };
}

function ritualAfter(obs: Observation, materials: readonly number[], cm: ChainMonster, placement: Placement): Observation {
  const next = cloneObservation(obs);
  const monsters = [...next.self.monsters];
  for (const slot of materials) monsters[slot] = null;
  const free = monsters.findIndex((m) => m === null);
  if (free >= 0) monsters[free] = simulatedMonster(cm, placement);
  next.self.monsters = monsters;
  return next;
}

function equipAfter(obs: Observation, slot: number, cm: ChainMonster): Observation {
  const next = cloneObservation(obs);
  const monsters = [...next.self.monsters];
  const target = monsters[slot];
  if (target) {
    monsters[slot] = { ...target, equipLevels: cm.equipLevels, equipCardIds: [...(cm.equipCardIds ?? [])] };
  }
  next.self.monsters = monsters;
  return next;
}

/** Aplica o efeito de uma mágica sobre a observação, só para estimar os ataques seguintes. */
function magicAfter(obs: Observation, effect: MagicEffect): Observation {
  const next = cloneObservation(obs);
  switch (effect.kind) {
    case 'damage':
      next.foe.lp = Math.max(0, next.foe.lp - effect.amount);
      break;
    case 'heal':
      next.self.lp = Math.min(8000, next.self.lp + effect.amount);
      break;
    case 'raigeki':
      next.foe.monsters = [];
      break;
    case 'dark-hole':
      next.self.monsters = next.self.monsters.map(() => null);
      next.foe.monsters = [];
      break;
    case 'destroy-type': {
      const hit = (m: MonsterInstance) => effect.types.includes(db.getCard(m.cardId).type);
      next.foe.monsters = next.foe.monsters.filter((f) => f.hidden || !hit(f.monster));
      if (effect.side === 'both') {
        next.self.monsters = next.self.monsters.map((m) => (m && hit(m) ? null : m));
      }
      break;
    }
    case 'destroy-atk-min':
      next.foe.monsters = next.foe.monsters.filter(
        (f) => f.hidden || effectiveStats(f.monster, obs.terrain).atk < effect.min,
      );
      break;
    case 'terrain':
      next.terrain = effect.terrain;
      break;
    case 'stop-defense':
      next.foe.monsters = next.foe.monsters.map((f) =>
        f.hidden ? f : { ...f, monster: { ...f.monster, position: 'attack', faceDown: false } },
      );
      break;
    case 'shadow-spell':
      next.foe.monsters = next.foe.monsters.map((f) =>
        f.hidden ? f : { ...f, monster: { ...f.monster, curseLevels: f.monster.curseLevels + 2 } },
      );
      break;
    case 'cursebreaker':
      next.self.monsters = next.self.monsters.map((m) => (m ? { ...m, curseLevels: 0 } : m));
      next.foe.monsters = next.foe.monsters.map((f) => (f.hidden ? f : { ...f, monster: { ...f.monster, curseLevels: 0 } }));
      break;
    case 'feather-duster':
      next.foe.spells = [];
      next.foe.monsters = next.foe.monsters.map((f) =>
        f.hidden ? f : { ...f, monster: { ...f.monster, equipLevels: 0, equipCardIds: [] } },
      );
      break;
    case 'swords':
    case 'reveal-all':
      break;
  }
  return next;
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
        out.push({ action: { type: 'play', handIndices: indices, fieldSlot }, score, after: equipAfter(obs, fieldSlot as number, cm) });
        continue;
      }
      const placement: Placement = choosePlacement(obs, cm);
      const stats = effectiveStats(cm, obs.terrain);
      let score = placedMonsterValue(obs, cm, placement);
      if (own) score -= monsterValue(own, obs.terrain);
      if (ids.length > 1 || own) score -= handCost;
      if (stats.atk > foeMaxVisibleAtk(obs)) score += 300;
      out.push({
        action: { type: 'play', handIndices: indices, fieldSlot, placement },
        score,
        after: summonAfter(obs, indices, cm, placement, fieldSlot),
      });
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
      if (isSupported(card) && obs.self.spells.some((s) => s === null)) {
        out.push({ action: { type: 'play', handIndices: [index], faceDown: true }, score: Number.EPSILON });
      }
    } else if (card.kind === 'magic') {
      const effect = MAGIC_EFFECTS[id];
      if (!effect) return;
      const score = magicScore(obs, effect, id);
      if (score !== null) {
        out.push({ action: { type: 'play', handIndices: [index] }, score, after: magicAfter(obs, effect) });
      }
    } else if (card.kind === 'ritual') {
      const info = db.getRitual(id);
      if (!info) return;
      const used: number[] = [];
      for (const mat of info.materials) {
        const slot = obs.self.monsters.findIndex((m, i) => m !== null && !m.faceDown && m.cardId === mat && !used.includes(i));
        if (slot < 0) return;
        used.push(slot);
      }
      const cm = { cardId: info.result, equipLevels: 0, equipCardIds: [], curseLevels: 0 };
      const gain =
        monsterValue(cm, obs.terrain) -
        used.reduce((s, slot) => s + monsterValue(obs.self.monsters[slot] as MonsterInstance, obs.terrain), 0);
      if (gain > 0) {
        const placement = choosePlacement(obs, cm);
        out.push({
          action: { type: 'play', handIndices: [index], placement },
          score: gain,
          after: ritualAfter(obs, used, cm, placement),
        });
      }
    }
  });
  return out;
}

const LETHAL_SCORE = 1_000_000;

/**
 * Valor total de uma jogada: o material imediato mais o plano de ataques que
 * ela habilita. Uma invocação pode atacar no mesmo turno, e uma mágica de
 * remoção pode liberar o campo para o dano direto — por isso a decisão não
 * pode olhar só para o valor da carta.
 */
function playValue(c: Candidate): number {
  if (!c.after) return c.score;
  const plan = planAttacks(c.after);
  const attack = plan?.score ?? 0;
  return c.score + (attack >= LETHAL_SCORE ? 2 * LETHAL_SCORE : attack * 0.6);
}

/** Melhor jogada de cartas, ou null se não houver nenhuma útil. */
export function decidePlay(obs: Observation): GameAction | null {
  // Se os ataques atuais já vencem, não gaste a jogada antes: ataque primeiro.
  if ((planAttacks(obs)?.score ?? 0) >= LETHAL_SCORE) return null;

  const all = [...chainCandidates(obs), ...singleCardCandidates(obs)].filter((c) => c.score > 0);
  all.sort((a, b) => b.score - a.score);
  const evaluated = all.length > 40 ? all.slice(0, 40) : all;
  let best: Candidate | null = null;
  let bestValue = Number.NEGATIVE_INFINITY;
  for (const c of evaluated) {
    const value = playValue(c);
    if (value > bestValue) {
      bestValue = value;
      best = c;
    }
  }
  return best ? best.action : null;
}

type AttackTarget = number | 'direct';

interface PlannedAttack {
  attackerSlot: number;
  target: AttackTarget;
}

interface AttackPlan {
  actions: PlannedAttack[];
  score: number;
}

interface Defender {
  slot: number;
  hidden: boolean;
  monster: MonsterInstance | null;
}

/**
 * Planeja a sequência inteira de ataques do turno, e não só o melhor ataque
 * imediato: usa o atacante mais fraco capaz de destruir cada defensor, guarda
 * os fortes para o dano direto quando o campo é limpo e evita trocas ruins.
 * A busca tem no máximo 5 atacantes e 6 alvos, então é barata o suficiente
 * para ser refeita após cada ataque (o estado muda com flips e armadilhas).
 */
export function planAttacks(obs: Observation): AttackPlan | null {
  if (!obs.attacksAllowed) return null;
  const attackers = obs.self.monsters.flatMap((m, slot) => (m && !m.hasAttacked ? [{ slot, monster: m }] : []));
  if (attackers.length === 0) return null;
  const defenders: Defender[] = obs.foe.monsters.map((f) => ({
    slot: f.slot,
    hidden: f.hidden,
    monster: f.hidden ? null : f.monster,
  }));
  const risk = trapRisk(obs);
  const dealtWeight = obs.foe.lp <= 2500 ? 1.25 : 1;
  const takenWeight = obs.self.lp <= 2500 ? 1.5 : 1.2;
  const threat = Math.max(
    foeMaxVisibleAtk(obs),
    obs.foe.monsters.some((f) => f.hidden) ? hiddenDefenseGuess(obs) : 0,
  );
  const exposure = attackers.map(({ monster }) =>
    monster.position === 'attack' && !monster.faceDown
      ? 0
      : Math.max(0, threat - effectiveStats(monster, obs.terrain).atk) * 0.3,
  );

  interface Pair {
    value: number;
    damage: number;
    remove: boolean;
  }
  const pairs: Pair[][] = attackers.map(({ monster }) =>
    defenders.map((defender) => {
      if (defender.hidden || defender.monster === null) {
        const atk = effectiveStats(monster, obs.terrain).atk;
        const guess = hiddenDefenseGuess(obs);
        return atk > guess
          ? { value: guess * 0.6, damage: 0, remove: true }
          : { value: -(guess - atk) * 1.2, damage: 0, remove: false };
      }
      const outcome = resolveBattle({ ...monster, position: 'attack', faceDown: false }, defender.monster, obs.terrain);
      const destroyedValue = outcome.defenderDestroyed ? monsterValue(defender.monster, obs.terrain) : 0;
      const lostValue = outcome.attackerDestroyed ? monsterValue(monster, obs.terrain) * 1.1 : 0;
      return {
        value:
          destroyedValue +
          outcome.damageToDefender * dealtWeight -
          outcome.damageToAttacker * takenWeight -
          lostValue,
        damage: outcome.damageToDefender,
        remove: outcome.defenderDestroyed,
      };
    }),
  );

  interface PlanNode {
    score: number;
    damage: number;
    actions: PlannedAttack[];
  }
  const memo = new Map<string, PlanNode>();
  const fullMask = (1 << defenders.length) - 1;
  const n = attackers.length;

  const solve = (index: number, mask: number, used: number): PlanNode => {
    const key = `${index}:${mask}:${used}`;
    const cached = memo.get(key);
    if (cached) return cached;
    let best: PlanNode = { score: 0, damage: 0, actions: [] };
    if (index >= n) {
      if (mask === 0) {
        const direct: PlanNode = { score: 0, damage: 0, actions: [] };
        for (let k = 0; k < n; k++) {
          if ((used & (1 << k)) !== 0) continue;
          const attacker = attackers[k] as { slot: number; monster: MonsterInstance };
          const damage = effectiveStats(attacker.monster, obs.terrain).atk;
          direct.score += damage * dealtWeight - risk - exposure[k]!;
          direct.damage += damage;
          direct.actions.push({ attackerSlot: attacker.slot, target: 'direct' });
        }
        best = direct;
      }
    } else {
      best = solve(index + 1, mask, used);
      const attacker = attackers[index] as { slot: number; monster: MonsterInstance };
      for (let j = 0; j < defenders.length; j++) {
        if ((mask & (1 << j)) === 0) continue;
        const pair = pairs[index]![j] as Pair;
        const nextMask = pair.remove ? mask & ~(1 << j) : mask;
        const sub = solve(index + 1, nextMask, used | (1 << index));
        const score = pair.value - risk - exposure[index]! + sub.score;
        const damage = pair.damage + sub.damage;
        if (score > best.score || (score === best.score && damage > best.damage)) {
          best = {
            score,
            damage,
            actions: [{ attackerSlot: attacker.slot, target: (defenders[j] as Defender).slot }, ...sub.actions],
          };
        }
      }
    }
    memo.set(key, best);
    return best;
  };

  const plan = solve(0, fullMask, 0);
  const lethal = plan.damage >= obs.foe.lp ? 1_000_000 : 0;
  const score = plan.score + lethal;
  return score > 0 && plan.actions.length > 0 ? { actions: plan.actions, score } : null;
}

/** Melhor primeiro ataque do plano, ou null. */
export function decideAttack(obs: Observation): { attackerSlot: number; target: AttackTarget; value: number } | null {
  const plan = planAttacks(obs);
  const first = plan?.actions[0];
  return plan && first ? { ...first, value: plan.score } : null;
}

/** Posição desejada de um monstro que não vai atacar: defende se há ameaça maior que seu ATK. */
function desiredPosition(obs: Observation, m: MonsterInstance): { position: 'attack' | 'defense'; faceDown: boolean } | null {
  const stats = effectiveStats(m, obs.terrain);
  const hiddenThreat = obs.foe.monsters.some((f) => f.hidden) ? hiddenDefenseGuess(obs) : 0;
  const threat = Math.max(foeMaxVisibleAtk(obs), hiddenThreat);
  if (threat <= stats.atk) return null;
  // A face de um monstro já em defesa não pode ser alterada sem trocar a posição.
  if (m.position === 'defense') return null;
  // Defesa virada para baixo não entrega a identidade e evita dano de batalha.
  return { position: 'defense', faceDown: true };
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
  // Planeja o turno de ataques inteiro antes de mexer nas posições: monstros
  // que ainda vão atacar não devem ser baixados para defesa.
  const plan = planAttacks(obs);
  const planned = new Set(plan?.actions.map((a) => a.attackerSlot) ?? []);
  if (obs.phase !== 'ended') {
    for (let slot = 0; slot < obs.self.monsters.length; slot++) {
      const m = obs.self.monsters[slot];
      if (!m || m.hasAttacked || m.faceDown || planned.has(slot)) continue;
      const want = desiredPosition(obs, m);
      if (want) return { type: 'setPosition', slot, position: want.position, faceDown: want.faceDown };
    }
  }
  const first = plan?.actions[0];
  if (first) return { type: 'attack', attackerSlot: first.attackerSlot, target: first.target };
  return { type: 'endTurn' };
}
