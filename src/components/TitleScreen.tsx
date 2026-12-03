import { useRef, useState } from 'react';

const MENU_EXIT_MS = 520;

/** Menu principal compacto, inspirado na seleção vertical do jogo original. */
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
      <div className="main-menu__stone" aria-hidden="true" />
      <div className="main-menu__vignette" aria-hidden="true" />

      <section className="main-menu__content" aria-labelledby="main-menu-title">
        <header className="main-menu__brand">
          <span>YU-GI-OH!</span>
          <h1 id="main-menu-title">FORBIDDEN MEMORIES</h1>
        </header>

        <nav className="main-menu__options" aria-label="Modos de jogo">
          <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-campaign">
            <span>CAMPAIGN</span>
          </button>
          <button type="button" className="main-menu__option is-demo" onClick={startDemo} disabled={leaving} data-testid="menu-demo">
            <span>DEMO</span>
          </button>
          <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-free-duel">
            <span>FREE DUEL</span>
          </button>
          <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-deck">
            <span>DECK</span>
          </button>
        </nav>
      </section>
    </main>
  );
}
