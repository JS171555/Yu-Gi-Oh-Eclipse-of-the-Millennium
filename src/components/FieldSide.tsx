import { MONSTER_SLOTS, SPELL_SLOTS } from '../types/field';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import { MonsterSlot } from './MonsterSlot';
import { SpellSlot } from './SpellSlot';

interface Props {
  game: GameState;
  owner: PlayerId;
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const ROW = 'mx-auto grid grid-cols-5 gap-[min(1.4vw,8px)]';
const ROW_STYLE = { width: 'calc(var(--slot-w) * 5 + min(1.4vw, 8px) * 4)' } as const;
const SPELL_STYLE = { width: 'calc((var(--slot-w) * 5 + min(1.4vw, 8px) * 4) * 0.78)' } as const;

/** Um lado do campo. O oponente tem as mágicas no topo; o jogador, embaixo (o centro fica no meio). */
export function FieldSide({ game, owner }: Props) {
  const monsters = (
    <div className={ROW} style={ROW_STYLE} data-testid={`${owner}-monsters`}>
      {range(MONSTER_SLOTS).map((i) => (
        <MonsterSlot key={i} game={game} owner={owner} slot={i} />
      ))}
    </div>
  );
  const spells = (
    <div className={ROW} style={SPELL_STYLE} data-testid={`${owner}-spells`}>
      {range(SPELL_SLOTS).map((i) => (
        <SpellSlot key={i} game={game} owner={owner} slot={i} />
      ))}
    </div>
  );
  return (
    <div className="flex flex-col gap-1.5">
      {owner === 'opponent' ? spells : monsters}
      {owner === 'opponent' ? monsters : spells}
    </div>
  );
}
