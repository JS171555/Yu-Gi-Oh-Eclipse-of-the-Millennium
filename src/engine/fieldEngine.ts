import { db } from '../data';
import { LEVEL_POINTS, TERRAIN_POINTS, TERRAIN_TYPES } from './cardEffects';
import type { MonsterInstance } from '../types/field';
import { MONSTER_SLOTS, SPELL_SLOTS, type Terrain } from '../types/field';
import type { GameState } from '../types/game';
import type { PlayerId, PlayerState } from '../types/player';

export interface Stats {
  atk: number;
  def: number;
}

/** Modificador de terreno (+500 / -500 / 0) para um tipo de monstro. */
export function terrainModifier(terrain: Terrain | null, monsterType: string): number {
  if (!terrain) return 0;
  const t = TERRAIN_TYPES[terrain];
  if (t.boost.includes(monsterType)) return TERRAIN_POINTS;
  if (t.penalty.includes(monsterType)) return -TERRAIN_POINTS;
  return 0;
}

/** ATK/DEF atuais: base + equips − maldições ± terreno (nunca abaixo de 0). Sem bônus de estrela. */
export function effectiveStats(m: Pick<MonsterInstance, 'cardId' | 'equipLevels' | 'curseLevels'>, terrain: Terrain | null): Stats {
  const card = db.getCard(m.cardId);
  const bonus = (m.equipLevels - m.curseLevels) * LEVEL_POINTS + terrainModifier(terrain, card.type);
  return { atk: Math.max(0, card.atk + bonus), def: Math.max(0, card.def + bonus) };
}

export function monsterCount(p: PlayerState): number {
  return p.monsters.filter((m) => m !== null).length;
}

export function firstFreeSlot(zone: ReadonlyArray<unknown>): number {
  return zone.findIndex((s) => s === null);
}

export function listMonsters(p: PlayerState): { slot: number; monster: MonsterInstance }[] {
  const out: { slot: number; monster: MonsterInstance }[] = [];
  p.monsters.forEach((m, slot) => {
    if (m) out.push({ slot, monster: m });
  });
  return out;
}

export function newPlayerZones(): Pick<PlayerState, 'monsters' | 'spells'> {
  return {
    monsters: Array<MonsterInstance | null>(MONSTER_SLOTS).fill(null),
    spells: Array(SPELL_SLOTS).fill(null),
  };
}

/** Remove o monstro do slot (vai ao cemitério com seus equips). Devolve o id destruído. */
export function destroyMonsterAt(state: GameState, who: PlayerId, slot: number): number | null {
  const p = state.players[who];
  const m = p.monsters[slot];
  if (!m) return null;
  p.monsters[slot] = null;
  p.graveyard.push(m.cardId, ...m.equipCardIds);
  return m.cardId;
}
