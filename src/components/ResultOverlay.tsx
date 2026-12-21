import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { db } from '../data';
import type { DuelReward } from '../engine/drops';
import type { GameState } from '../types/game';
import { ArrowLeft, RotateCcw, Skull, Trophy } from '../ui/icons';
import { WIN_REASON_PT } from '../ui/labels';
import { CardView } from './CardView';
import { RankedProgress } from './ranked/RankedProgress';
import { PromotionCeremony } from './ranked/PromotionCeremony';
import { useGameStore } from '../store/gameStore';

const RESULT_EXIT_MS = 300;

/** Tela de resultado: vitória ou derrota, recompensa de drop e ações de saída. */
export function ResultOverlay({
  game,
  onRestart,
  onMenu,
  reward = null,
  autoContinueAfterMs,
  onAutoContinue,
  online = false,
  rematchStatus = 'idle',
  rematchAccepted = false,
  rematchAcceptedCount = 0,
  onRematch,
}: {
  game: GameState;
  onRestart: () => void;
  onMenu: () => void;
  reward?: DuelReward | null;
  autoContinueAfterMs?: number;
  onAutoContinue?: () => void;
  online?: boolean;
  rematchStatus?: 'idle' | 'waiting' | 'starting';
  rematchAccepted?: boolean;
  rematchAcceptedCount?: number;
  onRematch?: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  const ranked = useGameStore((s) => s.online && s.onlineRanked);
  const [promotion, setPromotion] = useState<{ from: number; to: number; stars: number } | null>(null);
  const shownPromotion = useRef(false);
  const leaveTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
  }, []);

  useEffect(() => {
    if (autoContinueAfterMs === undefined || !onAutoContinue) return;
    const timer = window.setTimeout(onAutoContinue, autoContinueAfterMs);
    return () => window.clearTimeout(timer);
  }, [autoContinueAfterMs, onAutoContinue]);

  if (!game.winner || !game.winReason) return null;
  const won = game.winner === 'player';
  const reason = WIN_REASON_PT[game.winReason][won ? 'win' : 'lose'];
  const droppedCard = won && reward ? db.getCard(reward.cardId) : null;

  function handleMenu() {
    if (leaving) return;
    setLeaving(true);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    leaveTimer.current = window.setTimeout(onMenu, reducedMotion ? 0 : RESULT_EXIT_MS);
  }

  function handleRestart() {
    if (online) onRematch?.();
    else onRestart();
  }

  return (
    <div
      className={`result-screen overlay-in ${won ? 'is-victory' : 'is-defeat'}${leaving ? ' is-leaving' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={won ? 'Vitória' : 'Derrota'}
      aria-busy={leaving}
      data-testid="result-overlay"
    >
      <section className="result-card result-pop" data-testid="result-panel">
        <div className="result-card__crest" aria-hidden="true">
          {won ? <Trophy /> : <Skull />}
        </div>
        <p className="result-card__eyebrow">RESULTADO DO DUELO</p>
        <h2 className="result-card__title" data-testid="result-title">
          {won ? 'YOU WIN' : 'YOU LOSE'}
        </h2>
        <div className="result-card__rule" aria-hidden="true"><span /></div>
        <p className="result-card__reason">{reason}</p>
        {ranked ? <RankedProgress onPromotion={(info) => { if (shownPromotion.current) return; shownPromotion.current = true; setPromotion(info); }} /> : null}
        {droppedCard && reward ? (
          <div className="result-card__reward" data-testid="drop-reward">
            <div className="result-card__reward-copy">
              <p>RECOMPENSA · RANK {reward.rank.grade} {reward.rank.skill}</p>
              <strong>{droppedCard.name}</strong>
              <small>
                {reward.isNew ? 'NOVA CARTA' : `VOCÊ AGORA TEM ×${reward.copies}`}
                {' · '}enviada à sua coleção
              </small>
            </div>
            <div className="result-card__reward-art" aria-hidden="true">
              <CardView cardId={droppedCard.id} showStatIcons={false} />
            </div>
          </div>
        ) : null}
        {autoContinueAfterMs !== undefined && onAutoContinue ? null : (
          <div className="result-card__actions">
            {ranked ? null : <button type="button" onClick={handleRestart} disabled={online && (rematchAccepted || rematchStatus === 'starting')} className="result-card__button btn-gold" data-testid="play-again" aria-label="Tentar novamente">
              <RotateCcw className="h-5 w-5" aria-hidden /> <span className="result-card__button-label">{online && rematchAccepted ? 'AGUARDANDO REVANCHE' : 'JOGAR NOVAMENTE'}</span>
            </button>}
            <button
              type="button"
              onClick={handleMenu}
              className="result-card__menu-button btn-ghost btn-menu-return"
              data-testid="result-menu"
              aria-label="Voltar ao menu"
            >
              <ArrowLeft className="result-card__menu-icon--mobile" size={20} aria-hidden />
              <ArrowLeft className="result-card__menu-icon--desktop" size={17} aria-hidden />
              <span className="result-card__menu-label">Voltar ao menu</span>
            </button>
          </div>
        )}
        {online && rematchStatus === 'waiting' ? <p className="result-card__reason" data-testid="rematch-status">{rematchAccepted ? `Aguardando o adversário aceitar (${rematchAcceptedCount}/2)` : 'O adversário já aceitou a revanche. Confirme para reiniciar.'}</p> : null}
      </section>
      {promotion ? createPortal(<PromotionCeremony fromTier={promotion.from} toTier={promotion.to} stars={promotion.stars} onClose={() => setPromotion(null)} />, document.body) : null}
    </div>
  );
}
