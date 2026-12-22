import { db } from '../data';
import { effectiveStats } from '../engine/fieldEngine';
import type { MonsterInstance } from '../types/field';
import type { GameState } from '../types/game';
import { CARD_STAT_ICON_PATHS, KIND_PT, STAR_INFO, cardBadgeIconPath, cardMonsterTypeIconPath } from '../ui/labels';
import { CardView } from './CardView';

interface Props {
  cardId: number;
  game: GameState;
  /** Instância no campo: mostra estatísticas efetivas e estado de batalha. */
  monster?: MonsterInstance;
  compact: boolean;
  /** Miniatura da carta (própria e virada para baixo) ao lado das informações, sem aumentar a altura do painel. */
  preview?: boolean;
}

export function CardDetail({ cardId, game, monster, compact, preview = false }: Props) {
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
  const typeIcon = cardMonsterTypeIconPath(card);

  const infoIcon = (src: string, className = 'card-detail-icon') => (
    <img className={className} src={src} alt="" aria-hidden="true" draggable={false} onError={(event) => { event.currentTarget.hidden = true; }} />
  );

  return (
    <div className={`card-detail ${compact && !preview ? 'is-compact' : 'has-art'}${preview ? ' has-preview' : ''}`} data-testid="card-detail">
      {compact && !preview ? null : (
        <div className="card-detail-art" data-testid={preview ? 'card-detail-preview' : undefined}>
          <CardView cardId={cardId} stats={isMonster ? stats : undefined} star={monster?.star} isFusionResult={monster?.isFusionResult} />
        </div>
      )}
      <div className="card-detail-copy">
        <h3 className="card-detail-name">{card.name}</h3>
        <p className="card-detail-kind">
          <span className="card-detail-kind-item">{infoIcon(cardBadgeIconPath(card))}{KIND_PT[card.kind]}</span>
          {isMonster ? (
            <>
              <span className="card-detail-kind-separator">·</span>
              <span className="card-detail-kind-item">{typeIcon ? infoIcon(typeIcon) : null}{card.type}</span>
              <span className="card-detail-kind-separator">·</span>
              <span className="card-detail-kind-item">{card.attribute ?? 'Dark'}</span>
            </>
          ) : null}
        </p>
      </div>
      {isMonster ? (
        <p className="card-detail-stats">
          <span className="card-detail-stat-item">{infoIcon(CARD_STAT_ICON_PATHS.atk, 'card-detail-icon card-detail-stat-icon')} ATK <b>{stats.atk}</b></span>
          <span>/</span>
          <span className="card-detail-stat-item">{infoIcon(CARD_STAT_ICON_PATHS.def, 'card-detail-icon card-detail-stat-icon')} DEF <b>{stats.def}</b></span>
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
