import { useEffect, useRef, useState } from 'react';

const EXIT_DURATION_MS = 720;

export function GameSplash({ onComplete }: { onComplete: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const completionCallback = useRef(onComplete);

  useEffect(() => {
    completionCallback.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!leaving) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(() => completionCallback.current(), reducedMotion ? 0 : EXIT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  return (
    <main
      className={`game-splash${leaving ? ' is-leaving' : ''}`}
      data-testid="game-splash"
      aria-label="Tela de entrada de Yu-Gi-Oh! Forbidden Memories"
    >
      <img className="game-splash__background" src="/assets/intro/temple-night.webp" alt="" aria-hidden="true" draggable={false} />
      <div className="game-splash__veil" aria-hidden="true" />
      <div className="game-splash__content">
        <div className="game-splash__logo-panel">
          <img className="game-splash__logo" src="/assets/konami-logo.svg" alt="Konami" draggable={false} />
        </div>
        <p className="game-splash__presenter">APRESENTA</p>
        <span className="game-splash__rule" aria-hidden="true"><i /></span>
        <p className="game-splash__franchise">YU-GI-OH!</p>
        <h1 className="game-splash__title">FORBIDDEN MEMORIES</h1>
        <button
          className="game-splash__start"
          type="button"
          onClick={() => setLeaving(true)}
          disabled={leaving}
          data-testid="game-splash-start"
        >
          <span>INICIAR JOGO</span>
          <span className="game-splash__arrow" aria-hidden="true">›</span>
        </button>
        <p className="game-splash__hint">TOQUE OU PRESSIONE ENTER</p>
      </div>
    </main>
  );
}
