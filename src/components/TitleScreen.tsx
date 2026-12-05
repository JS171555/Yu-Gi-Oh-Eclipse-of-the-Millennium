import { useEffect, useRef, useState } from 'react';
import { BookOpen, Layers, Play, Swords, Wifi } from '../ui/icons';

const MENU_EXIT_MS = 520;
const FEEDBACK_DURATION_MS = 1400;

/** Menu principal centralizado com modos de jogo e início do duelo demo. */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const [comingSoonKey, setComingSoonKey] = useState(0);
  const [showComingSoon, setShowComingSoon] = useState(false);
  const launchStarted = useRef(false);
  const feedbackTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
  }, []);

  function showComingSoonNotice() {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
    setComingSoonKey((key) => key + 1);
    setShowComingSoon(true);
    feedbackTimer.current = window.setTimeout(() => {
      feedbackTimer.current = null;
      setShowComingSoon(false);
    }, FEEDBACK_DURATION_MS);
  }

  function startDemo() {
    if (launchStarted.current) return;
    launchStarted.current = true;
    setLeaving(true);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    window.setTimeout(onStart, reducedMotion ? 0 : MENU_EXIT_MS);
  }

  return (
    <main
      className={`main-menu-screen title-screen-enter${leaving ? ' is-leaving' : ''}`}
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
                alt="Yu-Gi-Oh! — Eclipse of the Millennium"
                decoding="async"
              />
            </h1>
          </header>
          <nav className="main-menu__options" aria-label="Modos de jogo">
            <button type="button" className="main-menu__option is-demo" onClick={startDemo} disabled={leaving} data-testid="menu-demo" data-action="start-battle" data-entry-side="left">
              <span className="main-menu__option-icon"><Play size={18} fill="currentColor" aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>DEMO</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-campaign" data-entry-side="right">
              <span className="main-menu__option-icon"><BookOpen size={18} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>CAMPAIGN</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-free-duel" data-entry-side="left">
              <span className="main-menu__option-icon"><Swords size={18} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>FREE DUEL</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-deck" data-entry-side="right">
              <span className="main-menu__option-icon"><Layers size={18} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>DECK</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-online-mode" data-entry-side="left">
              <span className="main-menu__option-icon"><Wifi size={18} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>Online mode</strong></span>
            </button>
          </nav>
        </section>
      </div>
      {showComingSoon ? (
        <div
          key={comingSoonKey}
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
