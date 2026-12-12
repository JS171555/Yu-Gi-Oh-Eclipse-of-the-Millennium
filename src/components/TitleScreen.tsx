import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { Cog, Gift } from '../ui/icons';

const FEEDBACK_DURATION_MS = 1400;
const ROUTE_EXIT_MS = 260;

/** Menu principal centralizado com modos de jogo, editor, Free Duel e Eventos Especiais. */
export function TitleScreen({ onStart, onDeck, onOpenFreeDuel, onOpenSpecialEvents, onOpenOnline, onOpenSettings, entering = false }: {
  onStart: () => void;
  onDeck: () => void;
  onOpenFreeDuel: () => void;
  onOpenSpecialEvents: () => void;
  onOpenOnline?: () => void;
  onOpenSettings?: () => void;
  /** Entrada suave vinda da logo de abertura. */
  entering?: boolean;
}) {
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [leavingTarget, setLeavingTarget] = useState<'deck' | 'free-duel' | 'online' | null>(null);
  const navigatingRef = useRef(false);
  const feedbackTimer = useRef<number | null>(null);
  const exitTimer = useRef<number | null>(null);
  const menuRef = useRef<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!entering || !menuRef.current) return;

      const root = menuRef.current;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      || document.documentElement.dataset.motion === 'reduced';
    const animationContext = gsap.context(() => {
      const layout = root.querySelector('.main-menu__layout');
      const panel = root.querySelector('.main-menu__panel');
      const brand = root.querySelector('.main-menu__brand');
      const eyebrow = root.querySelector('.main-menu__eyebrow');
      const logo = root.querySelector('.main-menu__brand img');
      const caption = root.querySelector('.main-menu__caption');
      const options = root.querySelectorAll('.main-menu__option');
      const utilities = root.querySelector('.main-menu__utilities');

      if (reducedMotion) {
        gsap.set([root, layout, panel, brand, eyebrow, logo, caption, options, utilities], { clearProps: 'all', autoAlpha: 1 });
        return;
      }

      gsap.set([root, layout, panel, brand, eyebrow, logo, caption, options, utilities], { autoAlpha: 0 });
      gsap.set([layout, panel, brand, logo, options, utilities], { x: 0, y: 0, scale: 1 });

      const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
      timeline
        .to(root, { autoAlpha: 1, duration: 0.22 })
        .fromTo(layout, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.56 }, '<')
        .fromTo(panel, { autoAlpha: 0, scale: 0.985 }, { autoAlpha: 1, scale: 1, duration: 0.48 }, '<0.06')
        .fromTo(brand, { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 0.52 }, '<0.04')
        .fromTo(eyebrow, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.34 }, '-=0.42')
        .fromTo(logo, { autoAlpha: 0, y: 14, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.58, ease: 'power2.out' }, '-=0.22')
        .fromTo(caption, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3 }, '-=0.22')
        .fromTo(utilities, { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.36 }, '-=0.3');

      options.forEach((option, index) => {
        const fromX = index % 2 === 0 ? -96 : 96;
        timeline.fromTo(
          option,
          { autoAlpha: 0, x: fromX, y: 8, scale: 0.985 },
          { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: 0.46, ease: 'power2.out' },
          index === 0 ? '-=0.12' : '-=0.29',
        );
      });

      timeline.to(logo, {
        y: -5,
        duration: 2.4,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      }, '+=0.08');
    }, root);

    return () => animationContext.revert();
  }, [entering]);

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

  function navigate(action: () => void, target?: 'deck' | 'free-duel' | 'online') {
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

  function openSpecialEvents() {
    navigate(onOpenSpecialEvents);
  }

  return (
    <main
      ref={menuRef}
      className={`main-menu-screen${entering ? ' is-entering' : ''}${leavingTarget ? ` is-leaving is-${leavingTarget}-leaving` : ''}`}
      data-testid="main-menu"
      aria-label="Menu principal"
    >
      <div className="main-menu__landscape" aria-hidden="true" />
      <div className="main-menu__vignette" aria-hidden="true" />

      <div className="main-menu__layout">
        <section className="main-menu__panel" aria-label="Seleção de modos de jogo">
          <header className="main-menu__brand">
            <p className="main-menu__eyebrow">DUEL ACADEMY · 2000 BC</p>
            <h1>
              <img
                src="/assets/menu/duel-title-logo.webp"
                alt="Yu-Gi-Oh Eclipse of the Millennium"
                decoding="async"
              />
            </h1>
            <p className="main-menu__caption">ENTER THE SHADOWS · WRITE YOUR LEGEND</p>
          </header>
          <nav className="main-menu__options" aria-label="Modos de jogo">
            <button type="button" className="main-menu__option is-demo" onClick={() => navigate(onStart)} data-testid="menu-demo" data-action="start-battle">
              <span className="main-menu__option-copy"><strong>DEMO</strong><small>STORY DUEL</small></span>
              <span className="main-menu__option-arrow" aria-hidden="true">↗</span>
            </button>
            <button type="button" className="main-menu__option is-locked" aria-disabled="true" onClick={showComingSoonNotice} data-testid="menu-campaign">
              <span className="main-menu__option-copy"><strong>CAMPAIGN</strong><small>COMING SOON</small></span>
              <span className="main-menu__option-arrow" aria-hidden="true">—</span>
            </button>
            <button type="button" className="main-menu__option is-free-duel" onClick={() => navigate(onOpenFreeDuel, 'free-duel')} disabled={leavingTarget !== null} data-testid="menu-free-duel">
              <span className="main-menu__option-copy"><strong>FREE DUEL</strong><small>CUSTOM MATCH</small></span>
              <span className="main-menu__option-arrow" aria-hidden="true">↗</span>
            </button>
            <button type="button" className="main-menu__option is-deck" onClick={() => navigate(onDeck, 'deck')} disabled={leavingTarget !== null} data-testid="menu-deck">
              <span className="main-menu__option-copy"><strong>DECK</strong><small>CARD LABORATORY</small></span>
              <span className="main-menu__option-arrow" aria-hidden="true">↗</span>
            </button>
            <button type="button" className="main-menu__option is-online" onClick={() => onOpenOnline && navigate(onOpenOnline, 'online')} data-testid="menu-online-mode">
              <span className="main-menu__option-copy"><strong>PvP Online</strong><small>REAL DUELISTS</small></span>
              <span className="main-menu__option-arrow" aria-hidden="true">↗</span>
            </button>
          </nav>
        </section>
      </div>
      <div className="main-menu__utilities" aria-label="Utilidades do menu">
        <button
          type="button"
          className="main-menu__settings"
          onClick={() => onOpenSettings?.()}
          data-testid="menu-settings"
          aria-label="Abrir configurações"
          title="Configurações"
        >
          <Cog size={19} strokeWidth={1.7} aria-hidden="true" />
          <span>CONFIG</span>
        </button>
        <button
          type="button"
          className="main-menu__gift"
          onClick={openSpecialEvents}
          data-testid="menu-iona-gift"
          aria-label="Eventos especiais"
          title="Eventos especiais"
        >
          <Gift size={22} strokeWidth={1.8} aria-hidden="true" />
          <span className="main-menu__gift-label">EVENTS</span>
        </button>
      </div>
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
