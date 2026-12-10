import { isAttackBlocked } from '../engine/turnManager';
import type { MonsterInstance, SpellSlot, Terrain } from '../types/field';
import type { DuelStats, GameState, Phase } from '../types/game';
import { otherPlayer, type PlayerId } from '../types/player';

/** Monstro do adversário: virado para cima (identidade conhecida) ou oculto (nada além da posição). */
export type FoeMonsterView =
  | { hidden: true; slot: number; position: 'defense' }
  | { hidden: false; slot: number; monster: MonsterInstance };

export interface FoeSpellView {
  slot: number;
  /** null quando a carta está virada para baixo. */
  cardId: number | null;
}

/** Placar público do adversário, usado para inferir o estilo de jogo sem revelar cartas. */
export type FoeStatsView = Pick<DuelStats, 'turns' | 'fusions' | 'faceDownPlays' | 'trapsTriggered'>;

/**
 * Tudo o que a IA pode saber. É construída a partir do GameState mas NUNCA inclui
 * a mão do adversário (só a contagem), a ordem dos decks, nem a identidade de
 * monstros/mágicas virados para baixo. A IA recebe apenas este objeto.
 */
export interface Observation {
  me: PlayerId;
  turn: number;
  phase: Phase;
  hasPlayed: boolean;
  terrain: Terrain | null;
  /** O turno permite atacar (não é o turno 1 e não há Swords of Revealing Light). */
  attacksAllowed: boolean;
  self: {
    lp: number;
    hand: readonly number[];
    monsters: readonly (MonsterInstance | null)[];
    spells: readonly (SpellSlot | null)[];
    deckCount: number;
  };
  foe: {
    lp: number;
    handCount: number;
    deckCount: number;
    monsters: readonly FoeMonsterView[];
    spells: readonly FoeSpellView[];
    stats: FoeStatsView;
  };
}

export function observe(state: GameState, me: PlayerId): Observation {
  const self = state.players[me];
  const foe = state.players[otherPlayer(me)];
  const foeStats = state.stats[otherPlayer(me)];
  const foeMonsters: FoeMonsterView[] = [];
  foe.monsters.forEach((m, slot) => {
    if (!m) return;
    foeMonsters.push(m.faceDown ? { hidden: true, slot, position: 'defense' } : { hidden: false, slot, monster: structuredClone(m) });
  });
  const foeSpells: FoeSpellView[] = [];
  foe.spells.forEach((s, slot) => {
    if (s) foeSpells.push({ slot, cardId: s.faceDown ? null : s.cardId });
  });
  return {
    me,
    turn: state.turn,
    phase: state.phase,
    hasPlayed: state.hasPlayed,
    terrain: state.terrain,
    attacksAllowed: state.turn > 1 && !isAttackBlocked(state, me),
    self: {
      lp: self.lp,
      hand: [...self.hand],
      monsters: structuredClone(self.monsters),
      spells: structuredClone(self.spells),
      deckCount: self.deck.length,
    },
    foe: {
      lp: foe.lp,
      handCount: foe.hand.length,
      deckCount: foe.deck.length,
      monsters: foeMonsters,
      spells: foeSpells,
      stats: {
        turns: foeStats.turns,
        fusions: foeStats.fusions,
        faceDownPlays: foeStats.faceDownPlays,
        trapsTriggered: foeStats.trapsTriggered,
      },
    },
  };
}
