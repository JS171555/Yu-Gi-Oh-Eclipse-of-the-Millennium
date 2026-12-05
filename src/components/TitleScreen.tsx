import { useRef, useState } from 'react';
import { BookOpen, Layers, Play, Swords, Wifi } from '../ui/icons';

const MENU_EXIT_MS = 520;

/** Menu principal centralizado com modos de jogo e início do duelo demo. */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const launchStarted = useRef(false);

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
            <h1>Yi-Gi-Oh Project</h1>
            <span className="main-menu__brand-rule" aria-hidden="true" />
            <p>Inspirado no forbidden memories</p>
          </header>
          <nav className="main-menu__options" aria-label="Modos de jogo">
            <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-campaign">
              <span className="main-menu__option-icon"><BookOpen size={18} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>CAMPAIGN</strong></span>
            </button>
            <button type="button" className="main-menu__option is-demo" onClick={startDemo} disabled={leaving} data-testid="menu-demo" data-action="start-battle">
              <span className="main-menu__option-icon"><Play size={18} fill="currentColor" aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><small>DEMO</small><strong>COMEÇAR BATALHA</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-free-duel">
              <span className="main-menu__option-icon"><Swords size={18} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>FREE DUEL</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-deck">
              <span className="main-menu__option-icon"><Layers size={18} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>DECK</strong></span>
            </button>
            <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-online-mode">
              <span className="main-menu__option-icon"><Wifi size={18} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>Online mode</strong></span>
            </button>
          </nav>
        </section>
      </div>
    </main>
  );
}
