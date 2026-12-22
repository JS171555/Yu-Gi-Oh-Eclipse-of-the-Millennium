import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties, ReactNode } from 'react';
import { db } from '../../data';
import { CardView } from '../CardView';
import { KIND_LABEL } from '../../shop/shopLogic';

/** Cartão da vitrine: arte existente do jogo em um palco iluminado + nome, categoria, nível e ação. */
export function ShopCardTile({ cardId, price, children, footnote, status, fx, index = 0, featured = false }: { cardId: number; price?: ReactNode; children: ReactNode; footnote?: ReactNode; status?: ReactNode; fx?: 'bought'; index?: number; featured?: boolean }) {
  const card = db.getCard(cardId);
  const [tipPos, setTipPos] = useState<{ left: number; top: number; width: number; below: boolean } | null>(null);
  const tipOpen = tipPos !== null;
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tipId = useId();
  const toggleTip = () => {
    if (tipOpen) { setTipPos(null); return; }
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    // Posicionado em coordenadas da janela (portal): nunca é cortado pelo cartão nem sai da tela.
    const margin = 12;
    const width = Math.min(250, window.innerWidth - margin * 2);
    const left = Math.max(margin, Math.min(r.right - width, window.innerWidth - width - margin));
    setTipPos({ left, top: r.top > 150 ? r.top - 8 : r.bottom + 8, width, below: r.top <= 150 });
  };
  useEffect(() => {
    if (!tipOpen) return undefined;
    const close = () => setTipPos(null);
    const down = (e: Event) => { const t = e.target as Node; if (!tipRef.current?.contains(t) && !btnRef.current?.contains(t)) close(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', esc); window.removeEventListener('scroll', close, true); window.removeEventListener('resize', close); };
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
            <div className="shop-tile__pricerow">
              {price}
              {card.description ? (
                <>
                  <button ref={btnRef} type="button" className="shop-tile__info" aria-label={`Descrição de ${card.name}`} aria-expanded={tipOpen} aria-controls={tipId} data-testid="shop-tile-info" onClick={toggleTip}>i</button>
                  {tipPos ? createPortal(<div ref={tipRef} className="shop-tile__tip" id={tipId} role="tooltip" data-testid="shop-tile-desc" style={{ left: tipPos.left, top: tipPos.top, width: tipPos.width, transform: tipPos.below ? undefined : 'translateY(-100%)' }}>{card.description}</div>, document.body) : null}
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
