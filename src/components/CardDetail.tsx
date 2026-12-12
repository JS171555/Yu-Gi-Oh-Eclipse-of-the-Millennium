import { db } from '../data';
import { effectiveStats } from '../engine/fieldEngine';
import type { MonsterInstance } from '../types/field';
import type { GameState } from '../types/game';
import { KIND_PT, STAR_INFO } from '../ui/labels';
import { CardView } from './CardView';

interface Props {
  cardId: number;
  game: GameState;
  /** Instância no campo: mostra estatísticas efetivas e estado de batalha. */
  monster?: MonsterInstance;
  compact: boolean;
}

export function CardDetail({ cardId, game, monster, compact }: Props) {
  const card = db.findCard(cardId);
  if (!card) {
    return (
      <div className={`card-detail ${compact ? 'is-compact' : 'has-art'}`} data-testid="card-detail">
        {compact ? null : <div className="card-detail-art"><CardView cardId={null} /></div>}
        <div className="card-detail-copy">
          <h3 className="card-detail-name">Carta oculta</h3>
          <p className="card-detail-kind">{monster ? (monster.position === 'attack' ? 'Ataque' : 'Defesa') : 'Virada para baixo'}</p>
        </div>
      </div>
    );
  }
  const stats = monster ? effectiveStats(monster, game.terrain) : { atk: card.atk, def: card.def };
  const isMonster = card.kind === 'monster';

  return (
    <div className={`card-detail ${compact ? 'is-compact' : 'has-art'}`} data-testid="card-detail">
      {compact ? null : (
        <div className="card-detail-art">
          <CardView cardId={cardId} stats={isMonster ? stats : undefined} star={monster?.star} />
        </div>
      )}
      <div className="card-detail-copy">
        <h3 className="card-detail-name">{card.name}</h3>
        <p className="card-detail-kind">
          {KIND_PT[card.kind]}
          {isMonster ? ` · ${card.type} · ${card.attribute}` : ''}
        </p>
      </div>
      {isMonster ? (
        <p className="card-detail-stats">
          ATK <b>{stats.atk}</b> <span>/</span> DEF <b>{stats.def}</b>
          {monster && (stats.atk !== card.atk || stats.def !== card.def) ? (
            <small>base {card.atk}/{card.def}</small>
          ) : null}
        </p>
      ) : null}
      {monster?.star ? (
        <span className="card-detail-star" title="Estrela guardiã atual">
          {STAR_INFO[monster.star].glyph} {STAR_INFO[monster.star].pt}
        </span>
      ) : null}
      {monster ? (
        <p className="card-detail-state">
          {monster.faceDown ? 'Oculta' : monster.position === 'attack' ? 'Ataque' : 'Defesa'}
          {monster.equipCardIds.length > 0 ? ` · Equip: ${monster.equipCardIds.map((id) => db.findCard(id)?.name ?? 'carta oculta').join(', ')}` : ''}
          {monster.curseLevels > 0 ? ` · −${monster.curseLevels * 500}` : ''}
        </p>
      ) : !isMonster && card.description ? (
        <p className="card-detail-state">{card.description}</p>
      ) : null}
    </div>
  );
}
