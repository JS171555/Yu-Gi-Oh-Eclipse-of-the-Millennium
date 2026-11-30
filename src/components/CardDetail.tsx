import { useState } from 'react';
import { db } from '../data';
import { effectiveStats } from '../engine/fieldEngine';
import { STRONG_AGAINST } from '../engine/guardianStars';
import type { MonsterInstance } from '../types/field';
import type { GameState } from '../types/game';
import { KIND_PT, STAR_INFO } from '../ui/labels';
import { CardView } from './CardView';

interface Props {
  cardId: number;
  game: GameState;
  /** Instância no campo (mostra ATK/DEF efetivos, estrela escolhida, equips). */
  monster?: MonsterInstance;
  compact: boolean;
}

export function CardDetail({ cardId, game, monster, compact }: Props) {
  const [expanded, setExpanded] = useState(false);
  const card = db.getCard(cardId);
  const stats = monster ? effectiveStats(monster, game.terrain) : { atk: card.atk, def: card.def };
  const isMonster = card.kind === 'monster';
  return (
    <div className="flex gap-3" data-testid="card-detail">
      {compact ? null : (
        <div className="w-28 shrink-0">
          <CardView cardId={cardId} stats={isMonster ? stats : undefined} star={monster?.star} />
        </div>
      )}
      <div className="min-w-0 flex-1 text-sm">
        <h3 className="font-display text-base font-bold leading-tight text-gold">{card.name}</h3>
        <p className="text-xs text-sand/80">
          {KIND_PT[card.kind]}
          {isMonster ? ` · ${card.type} · ${card.attribute} · ★${card.level}` : ''}
        </p>
        {isMonster ? (
          <p className="mt-1 font-display text-base">
            ATK <b>{stats.atk}</b> / DEF <b>{stats.def}</b>
            {monster && (stats.atk !== card.atk || stats.def !== card.def) ? (
              <span className="ml-1 text-xs text-sand/70">(base {card.atk}/{card.def})</span>
            ) : null}
          </p>
        ) : null}
        {isMonster && card.stars ? (
          <p className="mt-1 text-xs">
            {card.stars.map((s) => (
              <span
                key={s}
                className={`mr-2 inline-block rounded px-1 ${monster?.star === s ? 'bg-gold text-black' : 'bg-white/10'}`}
                title={`${STAR_INFO[s].pt} vence ${STAR_INFO[STRONG_AGAINST[s]].pt}`}
              >
                {STAR_INFO[s].glyph} {STAR_INFO[s].pt}
              </span>
            ))}
            <span className="text-sand/60">vence {card.stars.map((s) => STAR_INFO[STRONG_AGAINST[s]].pt).join(' / ')}</span>
          </p>
        ) : null}
        {monster ? (
          <p className="mt-1 text-xs text-sand/80">
            {monster.faceDown ? 'Virada para baixo' : monster.position === 'attack' ? 'Em ataque' : 'Em defesa'}
            {monster.equipCardIds.length > 0 ? ` · Equip: ${monster.equipCardIds.map((e) => db.getCard(e).name).join(', ')}` : ''}
            {monster.curseLevels > 0 ? ` · Enfraquecido (−${monster.curseLevels * 500})` : ''}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`mt-1 block w-full text-left text-xs italic text-sand/75 ${expanded || !compact ? '' : 'line-clamp-2'}`}
          aria-expanded={expanded}
        >
          {card.description}
        </button>
      </div>
    </div>
  );
}
