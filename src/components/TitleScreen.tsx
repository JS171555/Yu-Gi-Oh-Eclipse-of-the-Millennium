import { useEffect, useRef, useState } from 'react';
import { Gift } from '../ui/icons';

const FEEDBACK_DURATION_MS = 1400;
const ROUTE_EXIT_MS = 260;

/** Menu principal centralizado com modos de jogo e entradas para o editor e Free Duel. */
export function TitleScreen({ onStart, onDeck, onOpenFreeDuel, onOpenIonaChallenge, showIonaChallenge = true, entering = false }: {
  onStart: () => void;
  onDeck: () => void;
  onOpenFreeDuel: () => void;
  onOpenIonaChallenge?: () => void;
  showIonaChallenge?: boolean;
  /** Entrada suave vinda da logo de abertura. */
  entering?: boolean;
}) {
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [leavingTarget, setLeavingTarget] = useState<'deck' | 'free-duel' | null>(null);
  const navigatingRef = useRef(false);
  const feedbackTimer = useRef<number | null>(null);
  const exitTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
    if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
  }, []);

  function showComingSoonNotice() {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
    setShowComingSoon(true);
    feedbackTimer.current = window.setTimeout(() => {
      feedbackTimer.current = null;
      setShowComingSoon(false);
    }, FEEDBACK_DURATION_MS);
  }

  function navigate(action: () => void, target?: 'deck' | 'free-duel') {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    if (!target) {
      action();
      return;
    }
    setLeavingTarget(target);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    exitTimer.current = window.setTimeout(action, reducedMotion ? 0 : ROUTE_EXIT_MS);
  }

  function openIonaChallenge() {
    if (onOpenIonaChallenge) navigate(onOpenIonaChallenge);
  }

  return (
    <main
      className={`main-menu-screen${entering ? ' is-entering' : ''}${leavingTarget ? ` is-leaving is-${leavingTarget}-leaving` : ''}`}
      data-testid="main-menu"
      aria-label="Menu principal"
    >
      <div className="main-menu__landscape" aria-hidden="true" />
      <div className="main-menu__vignette" aria-hidden="true" />

      <div className="main-menu__layout">
        <section className="main-menu__panel" aria-label="Seleção de modos de jogo">
          <header className="main-menu__brand">
            <h1>
              <img
                src="/assets/menu/duel-title-logo.webp"
                alt="Yu-Gi-Oh Eclipse of the Millennium"
                decoding="async"
              />
            </h1>
          </header>
          <nav className="main-menu__options" aria-label="Modos de jogo">
            <button type="button" className="main-menu__option is-demo" onClick={() => navigate(onStart)} data-testid="menu-demo" data-action="start-battle">
              <span className="main-menu__option-copy"><strong>DEMO</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-campaign">
              <span className="main-menu__option-copy"><strong>CAMPAIGN</strong></span>
            </button>
            <button type="button" className="main-menu__option is-free-duel" onClick={() => navigate(onOpenFreeDuel, 'free-duel')} disabled={leavingTarget !== null} data-testid="menu-free-duel">
              <span className="main-menu__option-copy"><strong>FREE DUEL</strong></span>
            </button>
            <button type="button" className="main-menu__option is-deck" onClick={() => navigate(onDeck, 'deck')} disabled={leavingTarget !== null} data-testid="menu-deck">
              <span className="main-menu__option-copy"><strong>DECK</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-online-mode">
              <span className="main-menu__option-copy"><strong>Online mode</strong></span>
            </button>
          </nav>
        </section>
      </div>
      {showIonaChallenge && (
        <button
          type="button"
          className="main-menu__gift"
          onClick={openIonaChallenge}
          data-testid="menu-iona-gift"
          aria-label="Desafiar Iona"
          title="Desafiar Iona"
        >
          <Gift size={22} strokeWidth={1.8} aria-hidden="true" />
        </button>
      )}
      {showComingSoon ? (
        <div
          className="main-menu__feedback"
          role="status"
          aria-live="polite"
        >
          Em breve
        </div>
      ) : null}
    </main>
  );
}
