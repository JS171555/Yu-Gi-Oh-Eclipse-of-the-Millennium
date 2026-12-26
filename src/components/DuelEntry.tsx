import { useCallback, useEffect, useRef } from 'react';
import { tocarSomApresentacao } from '../ui/duelEntrySound';
import type { AnimationEvent as ReactAnimationEvent } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';

const ENTRY_DURATION_MS = 3_900;
const ENTRY_FALLBACK_PADDING_MS = 1_000;
const PRESENTATION_ANIMATIONS = new Set([
  'duel-entry-shroud',
  'duel-entry-underlight',
  'duel-entry-beam',
  'duel-entry-opponent',
  'duel-entry-player',
  'duel-entry-title',
]);

interface Props {
  playerName: string;
  opponentName: string;
  opponentPortraitSrc?: string;
  playerPortraitSrc?: string;
  onComplete: () => void;
}

/** Cena breve de abertura: os dois duelistas entram de lados opostos antes do campo ser revelado. */
export function DuelEntry({ playerName, opponentName, opponentPortraitSrc = '/assets/portraits/simon-muran-centered.webp', playerPortraitSrc = '/assets/portraits/yugi-muto-centered.webp', onComplete }: Props) {
  const completedAnimations = useRef(new Set<string>());
  const completionCalled = useRef(false);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const completeOnce = useCallback(() => {
    if (completionCalled.current) return;
    completionCalled.current = true;
    onCompleteRef.current();
  }, []);

  useEffect(() => { tocarSomApresentacao(); }, []);

  useEffect(() => {
    const reducedMotion = shouldReduceMotion();
    const fallbackDelay = reducedMotion ? ENTRY_FALLBACK_PADDING_MS : ENTRY_DURATION_MS + ENTRY_FALLBACK_PADDING_MS;
    const timer = window.setTimeout(completeOnce, fallbackDelay);
    return () => window.clearTimeout(timer);
  }, [completeOnce]);

  const handleAnimationEnd = useCallback((event: ReactAnimationEvent<HTMLDivElement>) => {
    if (!PRESENTATION_ANIMATIONS.has(event.animationName)) return;
    completedAnimations.current.add(event.animationName);
    if (completedAnimations.current.size === PRESENTATION_ANIMATIONS.size) completeOnce();
  }, [completeOnce]);

  return (
    <div
      className="duel-entry"
      role="status"
      aria-label={`Duelo iniciado: ${playerName} contra ${opponentName}`}
      data-testid="duel-entry"
      onAnimationEnd={handleAnimationEnd}
    >
      <div className="duel-entry__veil" aria-hidden="true" />
      <div className="duel-entry__beam" aria-hidden="true" />
      <div className="duel-entry__sigil" aria-hidden="true" data-testid="duel-entry-sigil">
        <span className="duel-entry__sigil-ring" />
        <span className="duel-entry__sigil-ring duel-entry__sigil-ring--inner" />
      </div>
      <div className="duel-entry__particles" aria-hidden="true" />

      <div className="duel-entry__duelist duel-entry__duelist--opponent">
        <img src={opponentPortraitSrc} alt="" draggable={false} />
        <span className="duel-entry__identity"><small>OPPONENT · CHALLENGER</small><strong>{opponentName}</strong></span>
      </div>
      <div className="duel-entry__duelist duel-entry__duelist--player">
        <img src={playerPortraitSrc} alt="" draggable={false} />
        <span className="duel-entry__identity"><small>PLAYER · DUELIST</small><strong>{playerName}</strong></span>
      </div>

      <div className="duel-entry__title" aria-hidden="true">
        <span>THE DUEL BEGINS</span>
        <h1>VS</h1>
        <i />
      </div>
    </div>
  );
}
