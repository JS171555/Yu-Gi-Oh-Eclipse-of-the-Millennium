import { useEffect } from 'react';

const ENTRY_DURATION_MS = 2_420;

interface Props {
  playerName: string;
  opponentName: string;
  onComplete: () => void;
}

/** Cena breve de abertura: os dois duelistas entram de lados opostos antes do campo ser revelado. */
export function DuelEntry({ playerName, opponentName, onComplete }: Props) {
  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(onComplete, reducedMotion ? 120 : ENTRY_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <div
      className="duel-entry"
      role="status"
      aria-label={`Duelo iniciado: ${playerName} contra ${opponentName}`}
      data-testid="duel-entry"
    >
      <div className="duel-entry__veil" aria-hidden="true" />
      <div className="duel-entry__beam" aria-hidden="true" />

      <div className="duel-entry__duelist duel-entry__duelist--opponent">
        <img src="/assets/portraits/simon-muran.webp" alt="" draggable={false} />
        <span className="duel-entry__identity"><small>OPPONENT</small><strong>{opponentName}</strong></span>
      </div>
      <div className="duel-entry__duelist duel-entry__duelist--player">
        <img src="/assets/portraits/yugi-muto.webp" alt="" draggable={false} />
        <span className="duel-entry__identity"><small>DUELIST</small><strong>{playerName}</strong></span>
      </div>

      <div className="duel-entry__title" aria-hidden="true">
        <span>THE DUEL BEGINS</span>
        <h1>DUEL</h1>
        <i />
      </div>
    </div>
  );
}
