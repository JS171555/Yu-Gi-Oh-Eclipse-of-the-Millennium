import { useEffect, useRef, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { db } from '../../data';
import { CardView } from '../CardView';
import { KIND_LABEL, saleValue } from '../../shop/shopLogic';
import { StarsIcon } from './StarsBalance';

/**
 * Confirmação de venda. Renderizada em um portal no <body> para ficar fixa na tela
 * (a página de trás não rola: a tela da loja recebe `is-modal-open`). Mostra a carta,
 * as Stars recebidas e pede confirmação explícita.
 */
export function SellDialog({ cardId, busy, onConfirm, onCancel }: { cardId: number; busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  const card = db.getCard(cardId);
  const reward = saleValue(card);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  return createPortal(
    <div className="shop-dialog" role="presentation" onClick={(event) => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
      <div className={`shop-dialog__panel${busy ? ' is-selling' : ''}`} role="alertdialog" aria-modal="true" aria-labelledby="sell-title" aria-describedby="sell-desc" data-testid="sell-dialog">
        <p className="shop-dialog__kicker">Confirmar venda</p>
        <div className="shop-dialog__stage">
          {busy ? (
            <span className="shop-sell-fx" aria-hidden="true">
              <i className="shop-sell-fx__ring" />
              {Array.from({ length: 6 }, (_, index) => <b key={index} className="shop-sell-fx__star" style={{ '--k': index } as CSSProperties} />)}
            </span>
          ) : null}
          <div className="shop-dialog__art" data-sell-art><CardView cardId={card.id} showLevelStars /></div>
        </div>
        <h2 id="sell-title">{card.name}</h2>
        <p className="shop-dialog__meta">{KIND_LABEL[card.kind]} · Nível {card.level}</p>
        <div className="shop-dialog__reward" id="sell-desc" aria-live="polite">
          <span>Você recebe</span>
          <strong><StarsIcon size={30} />{reward.toLocaleString('pt-BR')}<em>{reward === 1 ? 'Star' : 'Stars'}</em></strong>
        </div>
        <p className="shop-dialog__hint">1 cópia sai da sua coleção. A venda não pode ser desfeita.</p>
        <div className="shop-dialog__buttons">
          <button ref={cancelRef} type="button" className="shop-btn shop-btn--ghost" onClick={onCancel} disabled={busy}>Cancelar</button>
          <button type="button" className="shop-btn shop-btn--primary" onClick={onConfirm} disabled={busy}>{busy ? <><span className="shop-spinner" aria-hidden="true" />Vendendo…</> : 'Confirmar venda'}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
