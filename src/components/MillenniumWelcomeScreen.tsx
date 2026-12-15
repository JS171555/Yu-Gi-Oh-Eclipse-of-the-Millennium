import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { db } from '../data';
import { shouldReduceMotion } from '../store/settingsStore';
import { MillenniumChestAnimation, type ChestAnimationState } from '../ui/millennium-chest-animation.js';

const CHEST_ASSETS = '/assets/intro/millennium-chest';

export function MillenniumWelcomeScreen({ onComplete, onViewDeck, onBack }: {
  onComplete: () => void;
  onViewDeck: () => void;
  onBack: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<MillenniumChestAnimation | null>(null);
  const completedRef = useRef(false);
  const [animationState, setAnimationState] = useState<ChestAnimationState>('loading');
  const [completed, setCompleted] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = shouldReduceMotion();
    const animation = new MillenniumChestAnimation(canvas, {
      closedSrc: `${CHEST_ASSETS}/caixa_fechada.png`,
      openSrc: `${CHEST_ASSETS}/caixa_aberta.png`,
      deckSrc: `${CHEST_ASSETS}/deck.png`,
      shakeDuration: reducedMotion ? 0.45 : 2,
      riseDuration: reducedMotion ? 0.55 : 1.5,
      screenFlash: reducedMotion ? 0.12 : 0.35,
      onStateChange: setAnimationState,
      onComplete: () => {
        if (completedRef.current) return;
        completedRef.current = true;
        setCompleted(true);
        onComplete();
      },
    });
    animationRef.current = animation;
    void animation.ready.catch(() => {
      setLoadError(true);
      setAnimationState('loading');
    });

    return () => {
      animation.destroy();
      if (animationRef.current === animation) animationRef.current = null;
    };
  }, [onComplete]);

  function handleCanvasKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    if ((event.key === 'Enter' || event.key === ' ') && animationRef.current?.state === 'idle') {
      event.preventDefault();
      void animationRef.current.play();
    }
  }

  const hint = animationState === 'loading'
    ? 'Preparando sua jornada…'
    : animationState === 'idle'
      ? 'Toque na Caixa do Milênio para revelar seu deck'
      : completed
        ? `Deck inicial revelado · ${db.starterDeck.cards.length} cartas`
        : 'A energia do milênio está despertando…';

  return (
    <main className="main-menu-screen millennium-welcome" data-testid="millennium-welcome" aria-label="Boas-vindas ao jogo">
      <div className="main-menu__landscape" aria-hidden="true" />
      <div className="main-menu__vignette" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="millennium-welcome__canvas"
        data-testid="millennium-chest-canvas"
        role="button"
        tabIndex={loadError ? -1 : 0}
        aria-label="Caixa do Milênio. Toque ou pressione Enter para abri-la e revelar o deck inicial."
        aria-disabled={animationState !== 'idle'}
        onKeyDown={handleCanvasKeyDown}
      />
      <div className="millennium-welcome__overlay">
        <header className="millennium-welcome__heading">
          <p className="millennium-welcome__eyebrow">SEU PRIMEIRO PRESENTE</p>
          <h1>O seu caminho começa aqui</h1>
          <p className="millennium-welcome__subheading">A Caixa do Milênio guarda seu deck inicial.</p>
        </header>

        {loadError ? (
          <p className="millennium-welcome__error" role="alert">
            Não foi possível carregar a animação. Recarregue a página para tentar novamente.
          </p>
        ) : (
          <p className={`millennium-welcome__hint${completed ? ' is-complete' : ''}`} role="status" aria-live="polite">
            {hint}
          </p>
        )}

        {completed ? (
          <footer className="millennium-welcome__actions" data-testid="millennium-welcome-actions">
            <p>Seu deck está pronto para duelar.</p>
            <div className="millennium-welcome__buttons">
              <button type="button" className="btn-gold" data-testid="millennium-view-deck" onClick={onViewDeck}>
                Ver deck
              </button>
              <button type="button" className="btn-ghost" data-testid="millennium-back-menu" onClick={onBack}>
                Voltar
              </button>
            </div>
          </footer>
        ) : null}
      </div>
    </main>
  );
}
