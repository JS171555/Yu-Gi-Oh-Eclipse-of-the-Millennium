import { useEffect, useRef } from 'react';

const SPLASH_DURATION_MS = 5_200;

export function GameSplash({ onComplete }: { onComplete: () => void }) {
  const completionCallback = useRef(onComplete);

  useEffect(() => {
    completionCallback.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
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
