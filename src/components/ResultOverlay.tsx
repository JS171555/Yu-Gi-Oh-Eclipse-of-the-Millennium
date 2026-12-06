import { db } from '../data';
import type { DuelReward } from '../engine/drops';
import type { GameState } from '../types/game';
import { RotateCcw, Skull, Trophy } from '../ui/icons';
import { WIN_REASON_PT } from '../ui/labels';
import { CardView } from './CardView';

/** Tela de resultado: vitória ou derrota, recompensa de drop e botão JOGAR NOVAMENTE. */
export function ResultOverlay({
  game,
  onRestart,
  reward = null,
}: {
  game: GameState;
  onRestart: () => void;
  reward?: DuelReward | null;
}) {
  if (!game.winner || !game.winReason) return null;
  const won = game.winner === 'player';
  const reason = WIN_REASON_PT[game.winReason][won ? 'win' : 'lose'];
  const opponent = game.players.opponent;
  const droppedCard = won && reward ? db.getCard(reward.cardId) : null;

  return (
    <div
      className={`result-screen overlay-in ${won ? 'is-victory' : 'is-defeat'}`}
      role="dialog"
      aria-modal="true"
      aria-label={won ? 'Vitória' : 'Derrota'}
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
        <div className="result-card__stats" aria-label="Resumo do duelo">
          <span><small>TURNO</small><strong>{game.turn}</strong></span>
          <span><small>SEUS LP</small><strong>{game.players.player.lp}</strong></span>
          <span><small>{opponent.name} · LP</small><strong>{opponent.lp}</strong></span>
        </div>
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
              <CardView cardId={droppedCard.id} />
            </div>
          </div>
        ) : null}
        <button type="button" onClick={onRestart} className="result-card__button btn-gold" data-testid="play-again">
          <RotateCcw className="h-5 w-5" aria-hidden /> JOGAR NOVAMENTE
        </button>
      </section>
    </div>
  );
}
