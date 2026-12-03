import { useRef, useState } from 'react';
import { BookOpen, Layers, Play, Sparkles, Swords } from '../ui/icons';

const MENU_EXIT_MS = 520;

/** Menu principal após a introdução de Simon; apenas o modo de demonstração inicia o duelo. */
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
      <svg className="main-menu__landscape" viewBox="0 0 1000 440" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <defs>
          <linearGradient id="main-menu-pyramid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#e6c36f" stopOpacity="0.54" />
            <stop offset="1" stopColor="#3a2911" stopOpacity="0.06" />
          </linearGradient>
        </defs>
        <circle cx="510" cy="160" r="110" fill="#e6c36f" opacity="0.11" />
        <path d="M510 24 752 440H268Z" fill="url(#main-menu-pyramid)" stroke="#d9b25a" strokeOpacity=".42" />
        <path d="m170 210 168 230H0Z" fill="#b9954d" opacity=".18" />
        <path d="m842 180 158 260H672Z" fill="#b9954d" opacity=".2" />
        <path d="M0 430h1000v10H0z" fill="#d9b25a" opacity=".18" />
      </svg>
      <div className="main-menu__vignette" aria-hidden="true" />

      <div className="main-menu__layout">
        <header className="main-menu__brand">
          <span className="main-menu__crest" aria-hidden="true"><Sparkles size={23} /></span>
          <p className="main-menu__eyebrow">MEMORIES OF THE FORBIDDEN KINGDOM</p>
          <h1 className="main-menu__title"><span>YU-GI-OH!</span><strong>FORBIDDEN<br />MEMORIES</strong></h1>
          <p className="main-menu__subtitle">A DUELIST’S JOURNEY BEGINS</p>
          <span className="main-menu__rule" aria-hidden="true" />
        </header>

        <section className="main-menu__panel panel" aria-labelledby="main-menu-heading">
          <div className="main-menu__panel-heading">
            <span>01 <i aria-hidden="true" /> 04</span>
            <h2 id="main-menu-heading">SELECT MODE</h2>
          </div>
          <nav className="main-menu__options" aria-label="Game modes">
            <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-campaign">
              <span className="main-menu__option-icon"><BookOpen size={20} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>CAMPAIGN</strong><small>Embark on the royal journey</small></span>
              <span className="main-menu__status">COMING SOON</span>
            </button>
            <button type="button" className="main-menu__option is-demo" onClick={startDemo} disabled={leaving} data-testid="menu-demo">
              <span className="main-menu__option-icon"><Play size={19} fill="currentColor" aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>DEMO</strong><small>Duel Simon Muran</small></span>
              <span className="main-menu__status">PLAY</span>
            </button>
            <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-free-duel">
              <span className="main-menu__option-icon"><Swords size={20} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>FREE DUEL</strong><small>Choose your opponent</small></span>
              <span className="main-menu__status">COMING SOON</span>
            </button>
            <button type="button" className="main-menu__option is-locked" disabled aria-disabled="true" data-testid="menu-deck">
              <span className="main-menu__option-icon"><Layers size={20} aria-hidden="true" /></span>
              <span className="main-menu__option-copy"><strong>DECK</strong><small>Manage your collection</small></span>
              <span className="main-menu__status">COMING SOON</span>
            </button>
          </nav>
          <p className="main-menu__footnote"><span /> DEMO MODE · SIMON MURAN</p>
        </section>
      </div>
      <span className="main-menu__edition" aria-hidden="true">ANCIENT EGYPT · DUEL SYSTEM</span>
    </main>
  );
}
