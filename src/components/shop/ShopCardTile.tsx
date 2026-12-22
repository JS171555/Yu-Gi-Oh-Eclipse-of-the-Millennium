import type { ReactNode } from 'react';
import { db } from '../../data';
import { CardView } from '../CardView';
import { KIND_LABEL } from '../../shop/shopLogic';

/** Cartão da vitrine: arte existente do jogo em um palco iluminado + nome, categoria, nível e ação. */
export function ShopCardTile({ cardId, children, footnote, status }: { cardId: number; children: ReactNode; footnote?: ReactNode; status?: ReactNode }) {
  const card = db.getCard(cardId);
  return (
    <li className="shop-tile" data-testid="shop-tile" data-card-id={card.id} data-kind={card.kind}>
      <div className="shop-tile__stage">
        <div className="shop-tile__art"><CardView cardId={card.id} showIcons={false} /></div>
      </div>
      <div className="shop-tile__body">
        <h3 title={card.name}>{card.name}</h3>
        <p className="shop-tile__meta">
          <span className="shop-tile__kind">{KIND_LABEL[card.kind]}</span>
          {card.kind === 'monster' ? <span className="shop-tile__level">Nível {card.level}</span> : null}
          {status}
        </p>
        {footnote ? <p className="shop-tile__note">{footnote}</p> : null}
        <div className="shop-tile__action">{children}</div>
      </div>
    </li>
  );
}
