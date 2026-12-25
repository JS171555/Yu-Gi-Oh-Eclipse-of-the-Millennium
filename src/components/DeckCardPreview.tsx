import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { MAX_COPIES } from '../engine/deckManager';
import type { Card } from '../types/card';
import { CARD_STAT_ICON_PATHS, KIND_PT, STAR_INFO, cardBadgeIconPath, cardMonsterTypeIconPath } from '../ui/labels';
import { ChevronLeft, ChevronRight, Minus, Plus, X } from '../ui/icons';
import { CardView } from './CardView';

export interface DeckCardPreviewProps {
  card: Card;
  /** De onde a carta foi aberta: define a ação principal (remover do deck ou adicionar). */
  source: 'deck' | 'collection';
  ownedCopies: number;
  inDeck: number;
  supported: boolean;
  /** Motivo pelo qual a carta não pode ser adicionada agora (ou null se pode). */
  addBlockedReason: string | null;
  /** "3 de 40" */
  position: string;
  canNavigate: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
}

const FOCUSABLE = 'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])';

/**
 * Carta grande, no centro da tela, com todas as informações dela. Abre ao tocar numa carta do deck (ou ao segurar
 * uma da coleção) e fica aberta até o jogador fechar. Renderiza num portal: as variáveis de cor ficam em `.dk-preview`.
 */
export function DeckCardPreview(props: DeckCardPreviewProps) {
  const { card, source, ownedCopies, inDeck, supported, addBlockedReason, position, canNavigate, onAdd, onRemove, onPrev, onNext, onClose } = props;
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const handlers = useRef({ onPrev, onNext, onClose, canNavigate });
  handlers.current = { onPrev, onNext, onClose, canNavigate };

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      const h = handlers.current;
      if (event.key === 'Escape') { event.preventDefault(); h.onClose(); return; }
      if (event.key === 'ArrowLeft' && h.canNavigate) { event.preventDefault(); h.onPrev(); return; }
      if (event.key === 'ArrowRight' && h.canNavigate) { event.preventDefault(); h.onNext(); return; }
      if (event.key !== 'Tab') return;
      const items = dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!items || items.length === 0) return;
      const first = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); lastItem.focus(); }
      else if (!event.shiftKey && document.activeElement === lastItem) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, []);

  const isMonster = card.kind === 'monster';
  const typeIcon = cardMonsterTypeIconPath(card);
  const icon = (src: string, cls = 'dk-preview__icon') => (
    <img className={cls} src={src} alt="" aria-hidden="true" draggable={false} onError={(e) => { e.currentTarget.hidden = true; }} />
  );

  return createPortal(
    <div className="dk-preview" data-testid="deck-card-preview" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialogRef} className="dk-preview__dialog" role="dialog" aria-modal="true" aria-labelledby="dk-preview-title">
        <button ref={closeRef} type="button" className="dk-preview__close" onClick={onClose} aria-label="Fechar" data-testid="deck-preview-close">
          <X size={16} aria-hidden />
        </button>

        <div className="dk-preview__art">
          <CardView cardId={card.id} showIcons={false} />
        </div>

        <div className="dk-preview__info">
          <p className="dk-preview__kicker">{position}</p>
          <h2 id="dk-preview-title" className="dk-preview__name">{card.name}</h2>

          <p className="dk-preview__tags">
            <span className="dk-preview__tag">{icon(cardBadgeIconPath(card))}{KIND_PT[card.kind]}</span>
            {isMonster ? (
              <>
                <span className="dk-preview__tag">{typeIcon ? icon(typeIcon) : null}{card.type}</span>
                <span className="dk-preview__tag">{card.attribute ?? 'Dark'}</span>
              </>
            ) : null}
          </p>

          {isMonster ? (
            <div className="dk-preview__stats">
              <div className="dk-preview__stat">{icon(CARD_STAT_ICON_PATHS.atk, 'dk-preview__stat-icon')}<span>ATK</span><b>{card.atk}</b></div>
              <div className="dk-preview__stat">{icon(CARD_STAT_ICON_PATHS.def, 'dk-preview__stat-icon')}<span>DEF</span><b>{card.def}</b></div>
              <div className="dk-preview__stat is-level"><span>NÍVEL</span><b>{card.level}</b></div>
            </div>
          ) : null}

          {isMonster && card.stars ? (
            <p className="dk-preview__stars">
              <span>ESTRELAS GUARDIÃS</span>
              {card.stars.map((star) => (
                <b key={star}>{STAR_INFO[star].glyph} {STAR_INFO[star].pt}</b>
              ))}
            </p>
          ) : null}

          {card.description ? <p className="dk-preview__desc">{card.description}</p> : null}

          <dl className="dk-preview__meta">
            <div><dt>Você possui</dt><dd>×{ownedCopies}</dd></div>
            <div><dt>No deck</dt><dd>{inDeck}/{MAX_COPIES}</dd></div>
            {card.password ? <div><dt>Senha</dt><dd>{card.password}</dd></div> : null}
            {card.starchips > 0 ? <div><dt>Starchips</dt><dd>{card.starchips}</dd></div> : null}
          </dl>

          {!supported ? <p className="dk-preview__warn">Efeito ainda não implementado nesta demo.</p> : null}

          <div className="dk-preview__actions">
            {canNavigate ? (
              <div className="dk-preview__nav">
                <button type="button" className="dk-preview__nav-btn" onClick={onPrev} aria-label="Carta anterior" data-testid="deck-preview-prev"><ChevronLeft size={18} aria-hidden /></button>
                <button type="button" className="dk-preview__nav-btn" onClick={onNext} aria-label="Próxima carta" data-testid="deck-preview-next"><ChevronRight size={18} aria-hidden /></button>
              </div>
            ) : null}
            {source === 'deck' ? (
              <button type="button" className="dk-preview__btn is-danger" onClick={onRemove} data-testid="deck-preview-remove">
                <Minus size={14} aria-hidden /> REMOVER DO DECK
              </button>
            ) : (
              <button type="button" className="dk-preview__btn is-primary" onClick={onAdd} disabled={addBlockedReason !== null} data-testid="deck-preview-add">
                <Plus size={14} aria-hidden /> ADICIONAR AO DECK
              </button>
            )}
          </div>
          {source === 'collection' && addBlockedReason ? <p className="dk-preview__why">{addBlockedReason}</p> : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
