import type { ReactNode } from 'react';
import { db } from '../../data';
import { CardView } from '../CardView';
import { KIND_LABEL } from '../../shop/shopLogic';

/** Cartão da vitrine: arte existente do jogo + nome, categoria, nível e ação. */
export function ShopCardTile({ cardId, children, footnote, status }: { cardId: number; children: ReactNode; footnote?: ReactNode; status?: ReactNode }) {
  const card = db.getCard(cardId);
  return (
    <li className="shop-tile" data-testid="shop-tile" data-card-id={card.id}>
      <div className="shop-tile__art"><CardView cardId={card.id} showIcons={false} /></div>
      <div className="shop-tile__body">
        <h3 title={card.name}>{card.name}</h3>
        <p className="shop-tile__meta">
          <span>{KIND_LABEL[card.kind]}</span>
          {card.kind === 'monster' ? <span>Nível {card.level}</span> : null}
          {status}
        </p>
        {footnote ? <p className="shop-tile__note">{footnote}</p> : null}
        <div className="shop-tile__action">{children}</div>
      </div>
    </li>
  );
}
