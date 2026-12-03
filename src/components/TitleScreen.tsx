import { useRef, useState } from 'react';
import { db } from '../data';
import { BookOpen, Layers, Play, Sparkles, Swords } from '../ui/icons';

const MENU_EXIT_MS = 520;

/** Menu principal compacto com os modos de jogo e início do duelo demo. */
export function TitleScreen({ onStart }: { onStart: () => void }) {
  const simon = db.getDuelist(1);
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
        <header className="main-menu__brand">
          <span className="main-menu__crest" aria-hidden="true"><Sparkles size={20} /></span>
          <p className="main-menu__eyebrow">YU-GI-OH!</p>
          <h1 className="main-menu__title" id="main-menu-title">
            <span>FORBIDDEN</span>
            <strong>MEMORIES</strong>
          </h1>
          <div className="main-menu__opponent">
            <img src="/assets/portraits/simon-muran.webp" alt="" aria-hidden="true" />
            <span>
              <small>PRIMEIRO OPONENTE</small>
              <strong data-testid="opponent-name">{simon.name}</strong>
            </span>
          </div>
        </header>

        <section className="main-menu__panel" aria-labelledby="main-menu-heading">
          <div className="main-menu__panel-heading">
            <h2 id="main-menu-heading">MODO DE JOGO</h2>
          </div>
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
          </nav>
        </section>
      </div>
    </main>
  );
}
