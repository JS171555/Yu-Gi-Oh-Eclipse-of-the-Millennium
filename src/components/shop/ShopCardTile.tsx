import type { CSSProperties, ReactNode } from 'react';
import { db } from '../../data';
import { CardView } from '../CardView';
import { KIND_LABEL } from '../../shop/shopLogic';

/** Cartão da vitrine: arte existente do jogo em um palco iluminado + nome, categoria, nível e ação. */
export function ShopCardTile({ cardId, children, footnote, status, fx, index = 0 }: { cardId: number; children: ReactNode; footnote?: ReactNode; status?: ReactNode; fx?: 'bought'; index?: number }) {
  const card = db.getCard(cardId);
  return (
    <li className={`shop-tile${fx ? ' is-bought' : ''}`} style={{ '--i': Math.min(index, 11) } as CSSProperties} data-testid="shop-tile" data-card-id={card.id} data-kind={card.kind}>
      <div className="shop-tile__stage">
        <div className="shop-tile__art"><CardView cardId={card.id} /></div>
        {fx ? <><span className="shop-tile__burst" aria-hidden="true" /><span className="shop-tile__badge" role="status">Adquirida</span></> : null}
      </div>
      <div className="shop-tile__body">
        <h3 title={card.name}>{card.name}</h3>
        <p className="shop-tile__meta">
          <span className="shop-tile__kind">{KIND_LABEL[card.kind]}</span>
          {card.kind === 'monster' ? <span className="shop-tile__level">Nível {card.level}</span> : null}
          {status}
        </p>
        {card.description ? <p className="shop-tile__desc" data-testid="shop-tile-desc">{card.description}</p> : null}
        {footnote ? <p className="shop-tile__note">{footnote}</p> : null}
        <div className="shop-tile__action">{children}</div>
      </div>
    </li>
  );
}
