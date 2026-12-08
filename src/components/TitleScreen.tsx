import { useEffect, useRef, useState } from 'react';
import { BookOpen, Gift, Layers, Sparkles, Swords, Wifi } from '../ui/icons';

const MENU_EXIT_MS = 520;
const DECK_EXIT_MS = 320;
const FEEDBACK_DURATION_MS = 1400;

/** Menu principal centralizado com modos de jogo e entradas para o editor e Free Duel. */
export function TitleScreen({ onStart, onDeck, onOpenFreeDuel, onOpenIonaChallenge, showIonaChallenge = true, skipIntro = false }: {
  onStart: () => void;
  onDeck: () => void;
  onOpenFreeDuel: () => void;
  onOpenIonaChallenge?: () => void;
  showIonaChallenge?: boolean;
  skipIntro?: boolean;
}) {
  const [leavingTarget, setLeavingTarget] = useState<'demo' | 'deck' | 'free-duel' | 'iona' | null>(null);
  const leaving = leavingTarget !== null;
  const [comingSoonKey, setComingSoonKey] = useState(0);
  const [showComingSoon, setShowComingSoon] = useState(false);
  const leavingRef = useRef(false);
  const exitTimer = useRef<number | null>(null);
  const feedbackTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current);
    if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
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

  function leaveTo(target: 'demo' | 'deck' | 'free-duel' | 'iona', action: () => void) {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeavingTarget(target);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    exitTimer.current = window.setTimeout(action, reducedMotion ? 0 : target === 'deck' ? DECK_EXIT_MS : MENU_EXIT_MS);
  }

  function startDemo() {
    leaveTo('demo', onStart);
  }

  function openDeck() {
    leaveTo('deck', onDeck);
  }

  function openFreeDuel() {
    leaveTo('free-duel', onOpenFreeDuel);
  }

  function openIonaChallenge() {
    if (onOpenIonaChallenge) leaveTo('iona', onOpenIonaChallenge);
  }

  return (
    <main
      className={`main-menu-screen title-screen-enter${skipIntro ? ' is-returning' : ''}${leaving ? ' is-leaving' : ''}${leavingTarget === 'deck' ? ' is-deck-leaving' : ''}${leavingTarget === 'iona' ? ' is-iona-leaving' : ''}`}
      data-testid="main-menu"
      aria-label="Menu principal"
      aria-busy={leaving}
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
            <button type="button" className="main-menu__option is-demo" onClick={startDemo} disabled={leaving} data-testid="menu-demo" data-action="start-battle" data-entry-side="left">
              <span className="main-menu__option-icon" aria-hidden="true"><Swords size={19} /></span>
              <span className="main-menu__option-copy"><strong>DEMO</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-campaign" data-entry-side="right">
              <span className="main-menu__option-icon" aria-hidden="true"><BookOpen size={18} /></span>
              <span className="main-menu__option-copy"><strong>CAMPAIGN</strong></span>
            </button>
            <button type="button" className="main-menu__option is-free-duel" onClick={openFreeDuel} disabled={leaving} data-testid="menu-free-duel" data-entry-side="left">
              <span className="main-menu__option-icon" aria-hidden="true"><Sparkles size={18} /></span>
              <span className="main-menu__option-copy"><strong>FREE DUEL</strong></span>
            </button>
            <button type="button" className="main-menu__option is-deck" onClick={openDeck} disabled={leaving} data-testid="menu-deck" data-entry-side="right">
              <span className="main-menu__option-icon" aria-hidden="true"><Layers size={18} /></span>
              <span className="main-menu__option-copy"><strong>DECK</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-online-mode" data-entry-side="left">
              <span className="main-menu__option-icon" aria-hidden="true"><Wifi size={18} /></span>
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
          disabled={leaving}
          data-testid="menu-iona-gift"
          aria-label="Desafiar Iona"
          title="Desafiar Iona"
        >
          <Gift size={22} strokeWidth={1.8} aria-hidden="true" />
        </button>
      )}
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
