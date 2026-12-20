import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';
import { MillenniumChestAnimation, type ChestAnimationState } from '../ui/millennium-chest-animation.js';

const CHEST_ASSETS = '/assets/intro/millennium-chest';

export function MillenniumWelcomeScreen({ onComplete, onViewDeck, onBack }: {
  onComplete: () => void;
  onViewDeck: () => void;
  onBack: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLElement>(null);
  const actionsRef = useRef<HTMLElement>(null);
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
      closedSrc: `${CHEST_ASSETS}/caixa_fechada.webp`,
      openSrc: `${CHEST_ASSETS}/caixa_aberta.webp`,
      deckSrc: `${CHEST_ASSETS}/deck.webp`,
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

  // A caixa só pode ocupar o espaço livre entre o título e o card de ações, em qualquer tamanho de tela.
  // O card fica sempre no layout (invisível até a animação terminar), então o espaço é reservado desde o início
  // e a caixa não se mexe quando o card aparece.
  useEffect(() => {
    const overlay = overlayRef.current;
    const heading = headingRef.current;
    const actions = actionsRef.current;
    if (!overlay || !heading || !actions) return undefined;

    const applySafeArea = () => {
      // offsetTop/offsetHeight ignoram transformações (a entrada animada do card não altera a medida).
      animationRef.current?.setSafeArea({
        top: heading.offsetTop + heading.offsetHeight,
        bottom: Math.max(0, overlay.clientHeight - actions.offsetTop),
      });
    };

    applySafeArea();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(applySafeArea);
    observer?.observe(overlay);
    observer?.observe(heading);
    observer?.observe(actions);
    window.addEventListener('resize', applySafeArea);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', applySafeArea);
    };
  }, []);

  function handleCanvasKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    if ((event.key === 'Enter' || event.key === ' ') && animationRef.current?.state === 'idle') {
      event.preventDefault();
      void animationRef.current.play();
    }
  }

  const showTapHint = animationState === 'idle' && !completed;

  return (
    <main className="main-menu-screen millennium-welcome" data-testid="millennium-welcome" aria-label="CAIXA DO MILENIO">
      <div className="main-menu__landscape" aria-hidden="true" />
      <div className="main-menu__vignette" aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="millennium-welcome__canvas"
        data-testid="millennium-chest-canvas"
        role="button"
        tabIndex={loadError ? -1 : 0}
        aria-label="CAIXA DO MILENIO"
        aria-disabled={animationState !== 'idle'}
        onKeyDown={handleCanvasKeyDown}
      />
      <div ref={overlayRef} className="millennium-welcome__overlay">
        <header ref={headingRef} className="millennium-welcome__heading">
          <h1>CAIXA DO MILENIO</h1>
          <p className="millennium-welcome__subheading">SEU CAMINHO COMEÇA AQUI</p>
        </header>

        {showTapHint ? (
          <p className="millennium-welcome__hint" role="status" aria-live="polite">TOQUE NA CAIXA</p>
        ) : null}

        <footer
          ref={actionsRef}
          className={`millennium-welcome__actions${completed ? '' : ' is-pending'}`}
          data-testid={completed ? 'millennium-welcome-actions' : undefined}
          aria-hidden={completed ? undefined : true}
        >
          <p>SEU DECK ESTÁ PRONTO PARA DUELAR.</p>
          <div className="millennium-welcome__buttons">
            <button type="button" tabIndex={completed ? undefined : -1} className="millennium-plate millennium-plate--deck" data-testid={completed ? 'millennium-view-deck' : undefined} onClick={onViewDeck}>
              <span className="millennium-plate__icon" aria-hidden="true" />
              <span className="millennium-plate__label">VER DECK</span>
            </button>
            <button type="button" tabIndex={completed ? undefined : -1} className="millennium-plate millennium-plate--back" data-testid={completed ? 'millennium-back-menu' : undefined} onClick={onBack}>
              <span className="millennium-plate__icon" aria-hidden="true" />
              <span className="millennium-plate__label">VOLTAR</span>
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
}
