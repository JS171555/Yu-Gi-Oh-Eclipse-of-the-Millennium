import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { db } from '../../data';
import { CardView } from '../CardView';
import { KIND_LABEL } from '../../shop/shopLogic';

/** Cartão da vitrine: arte existente do jogo em um palco iluminado + nome, categoria, nível e ação. */
export function ShopCardTile({ cardId, price, children, footnote, status, fx, index = 0, featured = false }: { cardId: number; price?: ReactNode; children: ReactNode; footnote?: ReactNode; status?: ReactNode; fx?: 'bought'; index?: number; featured?: boolean }) {
  const card = db.getCard(cardId);
  const [tipOpen, setTipOpen] = useState(false);
  const tipRef = useRef<HTMLDivElement>(null);
  const tipId = useId();
  useEffect(() => {
    if (!tipOpen) return;
    const close = (e: Event) => { if (!tipRef.current?.contains(e.target as Node)) setTipOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setTipOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [tipOpen]);
  return (
    <li className={`shop-tile${fx ? ' is-bought' : ''}${featured ? ' is-featured' : ''}`} style={{ '--i': Math.min(index, 11) } as CSSProperties} data-testid="shop-tile" data-card-id={card.id} data-kind={card.kind}>
      <div className="shop-tile__stage">
        {featured ? <><span className="shop-tile__halo" aria-hidden="true" /><span className="shop-tile__ribbon">★ Destaque</span></> : null}
        <div className="shop-tile__art">
          <CardView cardId={card.id} />
          {featured ? <span className="shop-tile__sheen" aria-hidden="true"><i /></span> : null}
        </div>
        {featured ? <>{[0, 1, 2, 3].map((n) => <i key={n} className={`shop-tile__spark shop-tile__spark--${n}`} aria-hidden="true" />)}</> : null}
        {fx ? <><span className="shop-tile__burst" aria-hidden="true" /><span className="shop-tile__badge" role="status">Adquirida</span></> : null}
      </div>
      <div className="shop-tile__body">
        <h3 title={card.name}>{card.name}</h3>
        <p className="shop-tile__meta">
          <span className="shop-tile__kind">{KIND_LABEL[card.kind]}</span>
          {card.kind === 'monster' ? <span className="shop-tile__level">Nível {card.level}</span> : null}
          {status}
        </p>
        {footnote ? <p className="shop-tile__note">{footnote}</p> : null}
        <div className="shop-tile__action">
          {price ? (
            <div className="shop-tile__pricerow" ref={tipRef}>
              {price}
              {card.description ? (
                <>
                  <button type="button" className="shop-tile__info" aria-label={`Descrição de ${card.name}`} aria-expanded={tipOpen} aria-controls={tipId} data-testid="shop-tile-info" onClick={() => setTipOpen((v) => !v)}>i</button>
                  {tipOpen ? <div className="shop-tile__tip" id={tipId} role="tooltip" data-testid="shop-tile-desc">{card.description}</div> : null}
                </>
              ) : null}
            </div>
          ) : null}
          {children}
        </div>
      </div>
    </li>
  );
}
