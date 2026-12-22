import { useEffect, useRef } from 'react';
import { db } from '../../data';
import { CardView } from '../CardView';
import { saleValue } from '../../shop/shopLogic';
import { StarsAmount } from './StarsBalance';

/** Confirmação de venda: mostra a carta e quantas Stars o jogador receberá. */
export function SellDialog({ cardId, busy, onConfirm, onCancel }: { cardId: number; busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  const card = db.getCard(cardId);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);
  return (
    <div className="shop-dialog" role="presentation" onClick={(event) => { if (event.target === event.currentTarget && !busy) onCancel(); }}>
      <div className="shop-dialog__panel" role="alertdialog" aria-modal="true" aria-labelledby="sell-title" aria-describedby="sell-desc" data-testid="sell-dialog">
        <div className="shop-dialog__art"><CardView cardId={card.id} showIcons={false} /></div>
        <div className="shop-dialog__copy">
          <h2 id="sell-title">Vender {card.name}?</h2>
          <p id="sell-desc">Você entrega 1 cópia e recebe:</p>
          <StarsAmount className="shop-dialog__reward" value={saleValue(card)} />
          <p className="shop-dialog__hint">Nível {card.level} = {card.level} {card.level === 1 ? 'Star' : 'Stars'}. A venda não pode ser desfeita.</p>
          <div className="shop-dialog__buttons">
            <button ref={cancelRef} type="button" className="shop-btn shop-btn--ghost" onClick={onCancel} disabled={busy}>Cancelar</button>
            <button type="button" className="shop-btn shop-btn--primary" onClick={onConfirm} disabled={busy}>{busy ? 'Vendendo…' : 'Confirmar venda'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
