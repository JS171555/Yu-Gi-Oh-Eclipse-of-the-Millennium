import { useEffect, useRef } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';

const SPLASH_DURATION_MS = 5_000;

export function GameSplash({ onComplete }: { onComplete: () => void }) {
  const completionCallback = useRef(onComplete);

  useEffect(() => {
    completionCallback.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const reducedMotion = shouldReduceMotion();
    const timer = window.setTimeout(() => completionCallback.current(), reducedMotion ? 800 : SPLASH_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main
      className="game-splash"
      data-testid="game-splash"
      aria-label="Tela de entrada do jogo"
    >
      <img className="game-splash__logo" src="/assets/konami-logo.svg" alt="Konami" draggable={false} />
    </main>
  );
}
