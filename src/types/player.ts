import type { MonsterInstance, SpellSlot } from './field';

export type PlayerId = 'player' | 'opponent';

export interface PlayerState {
  id: PlayerId;
  name: string;
  lp: number;
  /** Topo do deck = índice 0. */
  deck: number[];
  hand: number[];
  graveyard: number[];
  monsters: (MonsterInstance | null)[];
  spells: (SpellSlot | null)[];
  /** Cartas mantidas na mão após a compra (jogador = 5; IA = valor do duelista). */
  handSize: number;
}

export const otherPlayer = (id: PlayerId): PlayerId => (id === 'player' ? 'opponent' : 'player');
