import type { GuardianStarName } from './card';
import type { Position, Terrain } from './field';
import type { PlayerId, PlayerState } from './player';

export type Phase = 'main' | 'battle' | 'ended';

export type WinReason = 'life-points' | 'deck-out' | 'exodia';

/**
 * Estatísticas observadas pelo cálculo de rank de Forbidden Memories.
 * Cada jogador tem as suas; apenas a do jogador define o rank/drop.
 */
export interface DuelStats {
  /** Turnos do jogador (cada início de turno seu). */
  turns: number;
  /** Fusões executadas (cada etapa de fusão, não cada cadeia). */
  fusions: number;
  /** Ataques que destruíram um monstro adversário em posição de ataque. */
  effectiveAttacks: number;
  /** Ataques adversários contra um monstro seu em defesa que sobreviveu. */
  defensiveWins: number;
  /** Cartas suas colocadas viradas para baixo (monstros ou mágicas). */
  faceDownPlays: number;
  /** Equipamentos aplicados. */
  equipMagics: number;
  /** Magias puras resolvidas (não equipamento/ritual). */
  pureMagics: number;
  /** Armadilhas acionadas automaticamente por uma condição. */
  trapsTriggered: number;
}

export interface GameState {
  /** ID do duelista no banco original (1 = Simon Muran). */
  opponentId: number;
  /** Estado do RNG original (LCG de 32 bits) — mantém a partida reproduzível. */
  rngSeed: number;
  rngDelta: number;
  /** Turno global, começando em 1 (turno 1 = jogador, sem ataques). */
  turn: number;
  active: PlayerId;
  phase: Phase;
  /** Já usou a jogada única de cartas neste turno. */
  hasPlayed: boolean;
  /** Marcador informativo; ativar cartas já baixadas não tem limite por turno. */
  hasActivatedSet: boolean;
  terrain: Terrain | null;
  players: Record<PlayerId, PlayerState>;
  stats: Record<PlayerId, DuelStats>;
  winner: PlayerId | null;
  winReason: WinReason | null;
  nextUid: number;
}

export interface Placement {
  position: Position;
  faceDown: boolean;
  /** Estrela guardiã escolhida; padrão = primeira estrela do monstro. */
  star?: GuardianStarName;
  /** Zona de monstro de destino (padrão = primeira livre). */
  slot?: number;
}

export type GameAction =
  /**
   * Jogada única do turno: 1 carta ou uma cadeia de fusão. `handIndices` é a ordem
   * de combinação. `fieldSlot` coloca um monstro do campo como primeiro elemento.
   */
  | { type: 'play'; handIndices: number[]; fieldSlot?: number; faceDown?: boolean; placement?: Placement }
  /** Ativa uma carta de mágica/equip/ritual que estava virada para baixo. */
  | { type: 'activateSet'; spellSlot: number; targetSlot?: number; placement?: Placement }
  | { type: 'setPosition'; slot: number; position: Position; faceDown?: boolean }
  | { type: 'attack'; attackerSlot: number; target: number | 'direct' }
  | { type: 'endTurn' };

export type GameEvent =
  | { type: 'turn-start'; player: PlayerId; turn: number }
  | { type: 'draw'; player: PlayerId; cardId: number }
  | { type: 'summon'; player: PlayerId; cardId: number; slot: number; faceDown: boolean; position: Position }
  | { type: 'fusion'; player: PlayerId; steps: FusionStepLog[]; resultId: number }
  | { type: 'fusion-failed'; player: PlayerId; inputs: number[]; fieldSlot?: number }
  | { type: 'equip'; player: PlayerId; equipId: number; slot: number }
  | { type: 'magic'; player: PlayerId; cardId: number }
  | { type: 'set-spell'; player: PlayerId; slot: number }
  | { type: 'ritual'; player: PlayerId; ritualId: number; resultId: number }
  | { type: 'terrain'; terrain: Terrain }
  | { type: 'position'; player: PlayerId; slot: number; position: Position; faceDown: boolean }
  | { type: 'attack'; attacker: PlayerId; attackerSlot: number; target: number | 'direct' }
  | { type: 'trap'; player: PlayerId; slot: number; cardId: number; effect: 'cancel-attack' }
  | { type: 'flip'; player: PlayerId; slot: number; cardId: number }
  | { type: 'destroyed'; player: PlayerId; slot: number; cardId: number }
  | { type: 'damage'; player: PlayerId; amount: number }
  | { type: 'heal'; player: PlayerId; amount: number }
  | { type: 'game-over'; winner: PlayerId; reason: WinReason };

export interface FusionStepLog {
  inputs: [number, number];
  output: number;
  kind: 'fusion' | 'equip' | 'none';
}

export interface ActionResult {
  state: GameState;
  events: GameEvent[];
}

export class RuleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RuleError';
  }
}
