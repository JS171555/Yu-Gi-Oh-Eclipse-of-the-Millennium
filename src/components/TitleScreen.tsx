import { useEffect, useRef, useState, type ReactNode } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';
import { Cog, Gift } from '../ui/icons';

const FEEDBACK_DURATION_MS = 1400;
const ROUTE_EXIT_MS = 260;
const STAGE_EXIT_MS = 240;

/** Tela única de entrada: autenticação e menu principal compartilham cenário e título. */
export function TitleScreen({ onStart, onDeck, onOpenFreeDuel, onOpenSpecialEvents, onOpenOnline, onOpenSettings, entering = false, authContent = null }: {
  onStart: () => void;
  onDeck: () => void;
  onOpenFreeDuel: () => void;
  onOpenSpecialEvents: () => void;
  onOpenOnline?: () => void;
  onOpenSettings?: () => void;
  /** Entrada suave vinda da logo de abertura. */
  entering?: boolean;
  /** Quando presente, mostra a etapa de autenticação no lugar dos modos de jogo. */
  authContent?: ReactNode;
}) {
  const stage = authContent ? 'auth' : 'menu';
  const [shownStage, setShownStage] = useState(stage);
  const [isEntering] = useState(entering);
  const swappedRef = useRef(false);
  // Mantém o login montado enquanto a animação de saída acontece.
  const lastAuthRef = useRef<ReactNode>(authContent);
  if (authContent) lastAuthRef.current = authContent;
  const stageLeaving = stage !== shownStage;
  const isAuth = shownStage === 'auth';
  const [showComingSoon, setShowComingSoon] = useState(false);
  const [leavingTarget, setLeavingTarget] = useState<'deck' | 'free-duel' | 'online' | null>(null);
  const navigatingRef = useRef(false);
  const feedbackTimer = useRef<number | null>(null);
  const exitTimer = useRef<number | null>(null);

  useEffect(() => {
    if (stage === shownStage) return;
    const timer = window.setTimeout(() => {
      swappedRef.current = true;
      setShownStage(stage);
    }, shouldReduceMotion() ? 0 : STAGE_EXIT_MS);
    return () => window.clearTimeout(timer);
  }, [stage, shownStage]);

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
      className={`main-menu-screen${isEntering ? ' is-entering' : ''}${isAuth ? ' is-auth' : ''}${isEntering || isAuth || swappedRef.current ? ' is-animated' : ''}${leavingTarget ? ` is-leaving is-${leavingTarget}-leaving` : ''}`}
      data-testid={isAuth ? 'auth-screen' : 'main-menu'}
      aria-label={isAuth ? 'Entrada do jogo' : 'Menu principal'}
    >
      <div className="main-menu__landscape" aria-hidden="true" />
      <div className="main-menu__vignette" aria-hidden="true" />

      <div className="main-menu__layout">
        <section className="main-menu__panel" aria-label={isAuth ? 'Autenticação' : 'Seleção de modos de jogo'}>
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
          <div className={`main-menu__stage${stageLeaving ? ' is-stage-leaving' : ''}`} inert={stageLeaving}>
            <div className="main-menu__stage-content" key={shownStage}>
              {isAuth ? lastAuthRef.current : (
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
              )}
            </div>
          </div>
        </section>
      </div>
      {isAuth ? null : (
        <div className="main-menu__utilities" aria-label="Utilidades do menu">
          <button
            type="button"
            className="main-menu__settings"
            onClick={() => onOpenSettings?.()}
            data-testid="menu-settings"
            aria-label="Abrir configurações"
            title="Configurações"
          >
            <Cog size={22} strokeWidth={1.7} aria-hidden="true" />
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
