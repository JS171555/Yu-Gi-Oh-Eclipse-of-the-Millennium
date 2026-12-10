import { db } from '../data';
import { resolveBattle } from '../engine/battleRules';
import type { MagicEffect } from '../engine/cardEffects';
import { effectiveStats } from '../engine/fieldEngine';
import { starAdvantage } from '../engine/guardianStars';
import type { ChainMonster } from '../engine/fusionEngine';
import type { Card, GuardianStarName } from '../types/card';
import type { MonsterInstance, Terrain } from '../types/field';
import type { Placement } from '../types/game';
import type { Observation } from './observation';

/** Valor heurístico de um monstro: ataque pesa mais que defesa. */
export const statValue = (atk: number, def: number): number => atk + 0.4 * def;

export function monsterValue(m: Pick<MonsterInstance, 'cardId' | 'equipLevels' | 'curseLevels'>, terrain: Terrain | null): number {
  const s = effectiveStats(m, terrain);
  return statValue(s.atk, s.def);
}

/** DEF esperada de um monstro oculto; sobe um pouco com o turno e a mão do adversário. */
export function hiddenDefenseGuess(obs: Observation): number {
  const turnFactor = Math.min(1.12, 0.9 + obs.turn * 0.008);
  const handFactor = Math.min(1.08, 1 + obs.foe.handCount * 0.012);
  // Quem funde com frequência tende a guardar monstros grandes virados para baixo.
  const turns = Math.max(1, obs.foe.stats.turns);
  const fusionFactor = Math.min(1.1, 1 + (obs.foe.stats.fusions / turns) * 0.06);
  return Math.round(HIDDEN_DEF_GUESS * turnFactor * handFactor * fusionFactor);
}

/** Dano direto que a IA ainda pode causar neste turno com os monstros que não atacaram. */
export function directDamagePotential(obs: Observation): number {
  let total = 0;
  for (const m of obs.self.monsters) {
    if (!m || m.hasAttacked) continue;
    total += effectiveStats(m, obs.terrain).atk;
  }
  return total;
}

/**
 * Bônus para efeitos que limpam o campo: se o dano direto restante já mata,
 * remover os defensores vale mais do que qualquer invocação.
 */
export function removalLethalBonus(obs: Observation): number {
  return obs.foe.monsters.length > 0 && directDamagePotential(obs) >= obs.foe.lp ? 1_000_000 : 0;
}

/** Quantidade de mágicas/armadilhas baixadas que podem responder a um ataque. */
export function faceDownSpellCount(obs: Observation): number {
  return obs.foe.spells.filter((s) => s.cardId === null).length;
}

/** Penalidade esperada por atacar às cegas contra cartas baixadas. */
export function trapRisk(obs: Observation): number {
  const s = obs.foe.stats;
  const turns = Math.max(1, s.turns);
  // Aprende o estilo: muitas cartas baixadas e armadilhas que dispararam elevam o risco;
  // baixar muito sem nenhuma disparar sugere blefe e reduz a cautela.
  const setRate = Math.min(1, s.faceDownPlays / turns / 2);
  const triggerRate = s.trapsTriggered / Math.max(1, s.faceDownPlays);
  const learned = 160 * setRate * (0.35 + 1.3 * Math.min(1, triggerRate * 2));
  return Math.min(3, faceDownSpellCount(obs)) * 220 + Math.round(learned);
}

/** Valor "cru" de uma carta da mão (para penalizar o consumo em fusões). */
export function rawCardValue(card: Card): number {
  if (card.kind === 'monster') return statValue(card.atk, card.def);
  if (card.kind === 'equip') return 300;
  return 200;
}

/** ATK do monstro visível mais forte do adversário em posição de ataque (0 se nenhum). */
export function foeMaxVisibleAtk(obs: Observation): number {
  let best = 0;
  for (const f of obs.foe.monsters) {
    if (f.hidden || f.monster.position !== 'attack') continue;
    best = Math.max(best, effectiveStats(f.monster, obs.terrain).atk);
  }
  return best;
}

/** Estrela com melhor saldo contra os monstros visíveis do adversário (empate → primeira). */
export function chooseStar(obs: Observation, stars: readonly [GuardianStarName, GuardianStarName]): GuardianStarName {
  const score = (s: GuardianStarName) => {
    let v = 0;
    for (const f of obs.foe.monsters) {
      if (f.hidden) continue;
      const adv = starAdvantage(s, f.monster.star);
      if (adv === 'attacker') v += 1;
      if (adv === 'defender') v -= 1;
    }
    return v;
  };
  return score(stars[1]) > score(stars[0]) ? stars[1] : stars[0];
}

/** Posição de um monstro recém-invocado: ataca se for competitivo; senão defende virado para baixo. */
export function choosePlacement(obs: Observation, cm: Pick<ChainMonster, 'cardId' | 'equipLevels' | 'curseLevels'>): Placement {
  const card = db.getCard(cm.cardId);
  const stats = effectiveStats(cm, obs.terrain);
  const hiddenThreat = obs.foe.monsters.some((f) => f.hidden) ? hiddenDefenseGuess(obs) : 0;
  const threat = Math.max(foeMaxVisibleAtk(obs), hiddenThreat);
  const star = card.stars ? chooseStar(obs, card.stars) : undefined;
  const aggressive = obs.foe.monsters.length === 0 || stats.atk >= threat;
  return aggressive
    ? { position: 'attack', faceDown: false, star }
    : { position: 'defense', faceDown: true, star };
}

/** Valor de um monstro já posicionado: defesa oculta vale mais que defesa exposta. */
export function placedMonsterValue(obs: Observation, cm: Pick<ChainMonster, 'cardId' | 'equipLevels' | 'curseLevels'>, placement: Placement): number {
  const stats = effectiveStats(cm, obs.terrain);
  if (placement.position === 'attack') {
    const exposure = Math.max(0, foeMaxVisibleAtk(obs) - stats.atk);
    return stats.atk + 0.35 * stats.def - exposure * 0.5;
  }
  return stats.def + 0.15 * stats.atk + (placement.faceDown ? 140 : 0);
}

// ---------------------------------------------------------------------------
// Valor das mágicas
// ---------------------------------------------------------------------------

function foeVisible(obs: Observation): MonsterInstance[] {
  return obs.foe.monsters.flatMap((f) => (f.hidden ? [] : [f.monster]));
}
const foeHiddenCount = (obs: Observation) => obs.foe.monsters.filter((f) => f.hidden).length;
const HIDDEN_VALUE = 900;

function terrainSwing(obs: Observation, terrain: Terrain): number {
  const value = (m: MonsterInstance, t: Terrain | null) => {
    const s = effectiveStats(m, t);
    return s.atk + 0.4 * s.def;
  };
  const mine = obs.self.monsters.reduce((s, m) => s + (m ? value(m, terrain) - value(m, obs.terrain) : 0), 0);
  const theirs = foeVisible(obs).reduce((s, m) => s + value(m, terrain) - value(m, obs.terrain), 0);
  return mine - theirs;
}

/** Pontuação de jogar uma mágica agora; null se não tiver utilidade. */
export function magicScore(obs: Observation, effect: MagicEffect, cardId: number): number | null {
  const mineCount = obs.self.monsters.filter((m) => m !== null).length;
  const vis = foeVisible(obs);
  const hidden = foeHiddenCount(obs);
  const foeCount = vis.length + hidden;
  const foeValue = vis.reduce((s, m) => s + monsterValue(m, obs.terrain), 0) + hidden * HIDDEN_VALUE;
  const myValue = obs.self.monsters.reduce((s, m) => s + (m ? monsterValue(m, obs.terrain) : 0), 0);
  switch (effect.kind) {
    case 'damage':
      return obs.foe.lp <= effect.amount ? 1_000_000 : effect.amount * 0.5;
    case 'heal': {
      const useful = Math.min(effect.amount, Math.max(0, 8000 - obs.self.lp));
      if (useful <= 0) return null;
      const urgency = obs.self.lp <= 2000 ? 0.9 : 0.6;
      return useful * urgency;
    }
    case 'raigeki':
      return foeCount > 0 ? foeValue + removalLethalBonus(obs) : null;
    case 'dark-hole': {
      const s = foeValue - myValue;
      return s > 0 ? s + removalLethalBonus(obs) : null;
    }
    case 'destroy-type': {
      const hit = (m: MonsterInstance) => effect.types.includes(db.getCard(m.cardId).type);
      const gain = vis.filter(hit).reduce((s, m) => s + monsterValue(m, obs.terrain), 0);
      const loss =
        effect.side === 'both' ? obs.self.monsters.reduce((s, m) => s + (m && hit(m) ? monsterValue(m, obs.terrain) : 0), 0) : 0;
      return gain - loss > 0 ? gain - loss + removalLethalBonus(obs) : null;
    }
    case 'destroy-atk-min': {
      const gain = vis
        .filter((m) => effectiveStats(m, obs.terrain).atk >= effect.min)
        .reduce((s, m) => s + monsterValue(m, obs.terrain), 0);
      return gain > 0 ? gain + removalLethalBonus(obs) : null;
    }
    case 'terrain': {
      if (obs.terrain === effect.terrain) return null;
      const s = terrainSwing(obs, effect.terrain);
      return s > 0 ? s : null;
    }
    case 'stop-defense': {
      if (mineCount === 0) return null;
      const n = obs.foe.monsters.filter((f) => f.hidden || f.monster.position === 'defense').length;
      if (n === 0) return null;
      const lethal = directDamagePotential(obs) >= obs.foe.lp ? 1_000_000 : 0;
      return n * 250 + lethal;
    }
    case 'swords':
      if (cardId !== 348 || foeCount === 0 || obs.self.spells.every((s) => s !== null)) return null;
      return Math.min(2500, 700 + 400 * foeCount) + (8000 - obs.self.lp) * 0.08;
    case 'reveal-all':
      return hidden > 0 ? 100 : null;
    case 'feather-duster': {
      const v = obs.foe.spells.reduce((s, sp) => s + (sp.cardId === 348 ? 2000 : 320), 0);
      return v > 0 ? v : null;
    }
    case 'shadow-spell':
      return foeCount > 0 ? vis.length * 1400 + hidden * 1100 : null;
    case 'cursebreaker': {
      const mineCursed = obs.self.monsters.reduce((s, m) => s + (m ? m.curseLevels * 700 : 0), 0);
      return mineCursed > 0 ? mineCursed : null;
    }
  }
}

// ---------------------------------------------------------------------------
// Ataques
// ---------------------------------------------------------------------------

/** Estimativa para monstros virados para baixo (a IA não vê o que são). */
const HIDDEN_DEF_GUESS = 1500;

/** Valor esperado de atacar `target` ('direct' ou monstro visível/oculto). Maior = melhor. */
export function attackValue(
  obs: Observation,
  attacker: MonsterInstance,
  target: { kind: 'direct' } | { kind: 'visible'; monster: MonsterInstance } | { kind: 'hidden' },
): number {
  const me = obs.self;
  const stats = effectiveStats(attacker, obs.terrain);
  const selfValue = monsterValue(attacker, obs.terrain);
  if (target.kind === 'direct') {
    return stats.atk >= obs.foe.lp ? 1_000_000 : stats.atk * 1.0 + 100;
  }
  if (target.kind === 'hidden') {
    // Aposta moderada: só ataca no escuro com ATK confortável.
    return stats.atk > HIDDEN_DEF_GUESS + 200 ? 400 : -500;
  }
  const o = resolveBattle({ ...attacker, position: 'attack', faceDown: false }, target.monster, obs.terrain);
  let v = 0;
  if (o.defenderDestroyed) v += monsterValue(target.monster, obs.terrain);
  v += o.damageToDefender;
  v -= o.damageToAttacker * 1.2;
  if (o.attackerDestroyed) v -= selfValue * 1.1;
  if (o.damageToDefender >= obs.foe.lp) v += 1_000_000;
  if (o.damageToAttacker >= me.lp) v -= 1_000_000;
  return v;
}
