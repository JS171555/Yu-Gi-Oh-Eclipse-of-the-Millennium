import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { DEMO_DEFEATED_DUELISTS, ROYAL_GUARD_VICTORY_DIALOGUES } from '../data/demoFinale';
import { ArrowLeft } from '../ui/icons';
import { SimonIntro } from './SimonIntro';
import '../demo-finale.css';

const BUTTON_DELAY_MS = 9_500;
const EXIT_MS = 700;

/** Estrelas decorativas: posição e tempo fixos para não variar entre renders. */
const STARS = Array.from({ length: 52 }, (_, index) => ({
  left: `${(index * 47 + 11) % 100}%`,
  top: `${(index * 31 + 5) % 70}%`,
  '--star-size': `${1 + (index % 3)}px`,
  '--star-delay': `${-((index * 0.8) % 6)}s`,
  '--star-time': `${3 + (index % 4)}s`,
}) as CSSProperties);

/**
 * Encerramento da Demo: o Guarda Real libera o caminho e a cena final mostra o eclipse cobrindo o sol,
 * o título do jogo e o convite para a jornada completa. Os enfeites Voltar (menu), Extra (eventos especiais) e Free (duelo livre) pendem do título e só aparecem no fim.
 */
export type DemoFinaleDestino = 'menu' | 'special-events' | 'free-duel';

export function DemoFinale({ onComplete }: { onComplete: (destino: DemoFinaleDestino) => void }) {
  const [phase, setPhase] = useState<'dialogue' | 'ending'>('dialogue');
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const callback = useRef(onComplete);
  useEffect(() => { callback.current = onComplete; }, [onComplete]);

  useEffect(() => {
    if (phase !== 'ending') return undefined;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(() => setReady(true), reduced ? 0 : BUTTON_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const finish = useCallback((destino: DemoFinaleDestino) => {
    setLeaving(true);
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    window.setTimeout(() => callback.current(destino), reduced ? 0 : EXIT_MS);
  }, []);

  if (phase === 'dialogue') {
    return <SimonIntro
      key="demo-finale-dialogue"
      onComplete={() => setPhase('ending')}
      dialogues={ROYAL_GUARD_VICTORY_DIALOGUES}
      sceneLabel="Diálogo após a vitória contra o Guarda Real"
      dataTestId="demo-finale-dialogue"
      finalPrompt="TOQUE PARA CONTINUAR"
      backgroundSrc="/assets/intro/palace-main-corridor-desktop.webp"
      mobileBackgroundSrc="/assets/intro/palace-main-corridor.webp"
      characterSrc="/assets/intro/royal-guard.webp"
      chapterTitle="PALÁCIO · OS PORTÕES SE ABREM"
      variant="royal-guard"
    />;
  }

  return (
    <main
      className={`demo-finale${ready ? ' is-ready' : ''}${leaving ? ' is-leaving' : ''}`}
      data-testid="demo-finale"
      aria-label="Fim da demo. Obrigado por jogar. A jornada continua."
      onClick={() => setReady(true)}
    >
      <img className="demo-finale__scene" src="/assets/intro/temple-night.webp" alt="" aria-hidden="true" draggable={false} />
      <div className="demo-finale__shade" aria-hidden="true" />
      <div className="demo-finale__stars" aria-hidden="true">
        {STARS.map((style, index) => <i key={index} style={style} />)}
      </div>
      <div className="demo-finale__eclipse" aria-hidden="true">
        <span className="demo-finale__corona" />
        <span className="demo-finale__moon" />
      </div>

      <section className="demo-finale__content">
        <p className="demo-finale__eyebrow">FIM DA DEMO</p>
        <h1 className="demo-finale__logo">
          <img src="/assets/menu/duel-title-logo-christmas.webp" alt="Yu-Gi-Oh! Eclipse of the Millennium" decoding="async" draggable={false} />
        </h1>
        <div className="demo-finale__hang">
          <button type="button" className="main-menu__corner demo-finale__ornament demo-finale__ornament--left" data-testid="demo-finale-menu" aria-label="Voltar ao menu" onClick={(event) => { event.stopPropagation(); finish('menu'); }} disabled={!ready} tabIndex={ready ? 0 : -1}>
            <span className="main-menu__corner-ring"><ArrowLeft size={36} strokeWidth={2} color="#f5d98f" aria-hidden="true" /><span className="main-menu__corner-label">VOLTAR</span></span>
          </button>
          <button type="button" className="main-menu__corner demo-finale__ornament demo-finale__ornament--center" data-testid="demo-finale-extra" aria-label="Extra: eventos especiais" onClick={(event) => { event.stopPropagation(); finish('special-events'); }} disabled={!ready} tabIndex={ready ? 0 : -1}>
            <span className="main-menu__corner-ring"><img src="/assets/menu/icons/special-events.webp" alt="" width={58} height={58} draggable={false} decoding="async" /><span className="main-menu__corner-label">EXTRA</span></span>
          </button>
          <button type="button" className="main-menu__corner demo-finale__ornament demo-finale__ornament--right" data-testid="demo-finale-free-duel" aria-label="Free Duel: duelo livre" onClick={(event) => { event.stopPropagation(); finish('free-duel'); }} disabled={!ready} tabIndex={ready ? 0 : -1}>
            <span className="main-menu__corner-ring"><img src="/assets/menu/icons/free-duel.webp" alt="" width={58} height={58} draggable={false} decoding="async" /><span className="main-menu__corner-label">FREE</span></span>
          </button>
        </div>
        <p className="demo-finale__thanks">Obrigado por jogar.</p>
        <div className="demo-finale__defeated">
          <span>DUELISTAS DERROTADOS</span>
          <strong>{DEMO_DEFEATED_DUELISTS.join('  ·  ')}</strong>
        </div>
        <p className="demo-finale__continues">A JORNADA CONTINUA…</p>
      </section>
    </main>
  );
}
