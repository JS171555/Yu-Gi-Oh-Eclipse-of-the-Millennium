import type { GuardianStarName } from './card';

export type Position = 'attack' | 'defense';

export type Terrain = 'forest' | 'wasteland' | 'mountain' | 'sogen' | 'umi' | 'yami';

export const MONSTER_SLOTS = 5;
export const SPELL_SLOTS = 5;

export interface MonsterInstance {
  uid: number;
  cardId: number;
  /** A instância foi realmente criada como resultado de uma fusão. */
  isFusionResult?: boolean;
  /** Monstros virados para baixo estão sempre em defesa. */
  faceDown: boolean;
  position: Position;
  /** Estrela guardiã escolhida na invocação. */
  star: GuardianStarName;
  /** Níveis de equipamento acumulados (+500 ATK/DEF cada). */
  equipLevels: number;
  equipCardIds: number[];
  /** Níveis removidos por Shadow Spell (-500 ATK/DEF cada). */
  curseLevels: number;
  /** Já atacou neste turno (também trava a mudança de posição). */
  hasAttacked: boolean;
}

export interface SpellSlot {
  uid: number;
  cardId: number;
  /** Mantém a origem de fusão de uma carta não-monstro baixada no campo. */
  isFusionResult?: boolean;
  faceDown: boolean;
  /** Turnos restantes (cartas duradouras, ex.: Swords of Revealing Light). */
  turnsLeft: number | null;
}

export type MonsterZone = ReadonlyArray<MonsterInstance | null>;
export type SpellZone = ReadonlyArray<SpellSlot | null>;
