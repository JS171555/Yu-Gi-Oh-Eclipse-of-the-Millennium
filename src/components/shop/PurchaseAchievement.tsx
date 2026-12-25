import { useEffect, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { db } from '../../data';
import { shouldReduceMotion } from '../../store/settingsStore';
import { CardView } from '../CardView';
import { KIND_LABEL } from '../../shop/shopLogic';

const AUTO_CLOSE_MS = 4200;
const AUTO_CLOSE_REDUCED_MS = 2200;

/** Faíscas que explodem do centro: ângulo, distância e tempo fixos para não variar entre renders. */
const SPARKS = Array.from({ length: 22 }, (_, index) => ({
  '--a': `${(index * 360) / 22 + (index % 2 ? 8 : 0)}deg`,
  '--d': `${150 + ((index * 37) % 120)}px`,
  '--s': `${0.55 + ((index * 13) % 7) / 10}`,
  '--t': `${(index % 5) * 40}ms`,
}) as CSSProperties);

/**
 * Conquista ao comprar uma carta: a carta gira até mostrar a frente em meio a raios dourados e faíscas.
 * Só visual: a compra já foi confirmada pelo servidor quando isto aparece. Toque ou Esc para continuar.
 */
export function PurchaseAchievement({ cardId, onClose }: { cardId: number; onClose: () => void }) {
  const card = db.getCard(cardId);
  useEffect(() => {
    const timer = window.setTimeout(onClose, shouldReduceMotion() ? AUTO_CLOSE_REDUCED_MS : AUTO_CLOSE_MS);
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' || event.key === 'Enter') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.clearTimeout(timer); window.removeEventListener('keydown', onKey); };
  }, [onClose]);

  return createPortal(
    <div className="shop-win" role="status" aria-label={`Nova carta conquistada: ${card.name}`} data-testid="purchase-achievement" onClick={onClose}>
      <div className="shop-win__rays" aria-hidden="true" />
      <div className="shop-win__glow" aria-hidden="true" />
      <div className="shop-win__sparks" aria-hidden="true">
        {SPARKS.map((style, index) => <i key={index} style={style} />)}
      </div>
      <p className="shop-win__kicker"><span>Nova carta conquistada</span></p>
      <div className="shop-win__flip">
        <div className="shop-dialog__art shop-win__art"><CardView cardId={card.id} showLevelStars /></div>
        <span className="shop-win__shine" aria-hidden="true" />
      </div>
      <h2 className="shop-win__name">{card.name}</h2>
      <p className="shop-win__meta">{KIND_LABEL[card.kind]}{card.kind === 'monster' ? ` · Nível ${card.level}` : ''} · adicionada à sua coleção</p>
      <span className="shop-win__hint" aria-hidden="true">TOQUE PARA CONTINUAR</span>
    </div>,
    document.body,
  );
}
