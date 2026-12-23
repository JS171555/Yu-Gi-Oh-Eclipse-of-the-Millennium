import { useEffect, useRef, useState, type AnimationEvent } from 'react';
import { DARTZ_DUELIST_ID, ROYAL_GUARD_DUELIST_ID } from '../data';
import { ArrowLeft } from '../ui/icons';

const ATTACK_ICON = '/assets/duel-buttons/mobile/attack.webp';

const ROUTE_EXIT_MS = 260;
const ROUTE_SETTLE_MS = 140;

interface Props {
  simonUnlocked: boolean;
  simonDefeatCount: number;
  ionaUnlocked?: boolean;
  ionaDefeatCount?: number;
  royalGuardUnlocked?: boolean;
  royalGuardDefeatCount?: number;
  dartzUnlocked?: boolean;
  dartzDefeatCount?: number;
  onBack: () => void;
  onSelectDuelist: (duelistId: number) => void;
}

/** Lista de oponentes disponíveis no Free Duel; todos usam o fluxo normal de partida. */
export function FreeDuelScreen({ simonUnlocked, simonDefeatCount, ionaUnlocked = false, ionaDefeatCount = 0, royalGuardUnlocked = false, royalGuardDefeatCount = 0, dartzUnlocked = false, dartzDefeatCount = 0, onBack, onSelectDuelist }: Props) {
  const [leaving, setLeaving] = useState(false);
  const navigatingRef = useRef(false);
  const transitionTimer = useRef<number | null>(null);
  const nextNavigation = useRef<(() => void) | null>(null);

  useEffect(() => () => {
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
  }, []);

  function leaveTo(next: () => void, animateExit = false) {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    if (!animateExit) {
      next();
      return;
    }
    setLeaving(true);
    nextNavigation.current = next;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    transitionTimer.current = window.setTimeout(finishNavigation, reducedMotion ? 0 : ROUTE_EXIT_MS + ROUTE_SETTLE_MS + 120);
  }

  function finishNavigation() {
    const next = nextNavigation.current;
    nextNavigation.current = null;
    transitionTimer.current = null;
    next?.();
  }

  function handleExitAnimationEnd(event: AnimationEvent<HTMLElement>) {
    if (!leaving || event.target !== event.currentTarget || event.animationName !== 'route-screen-exit') return;
    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    transitionTimer.current = window.setTimeout(finishNavigation, ROUTE_SETTLE_MS);
  }

  const hasAvailableDuelists = ionaUnlocked || simonUnlocked || royalGuardUnlocked || dartzUnlocked;

  return (
    <main
      className={`free-duel-screen${leaving ? ' is-leaving' : ''}`}
      data-testid="free-duel-screen"
      aria-label="Duelo livre"
      onAnimationEnd={handleExitAnimationEnd}
    >
      <div className="free-duel-screen__landscape" aria-hidden="true" />
      <div className="free-duel-screen__vignette" aria-hidden="true" />
      <header className="screen-header free-duel-screen__header">
        <button
          type="button"
          className="free-duel-screen__back btn-menu-return screen-return"
          onClick={() => leaveTo(onBack, true)}
          disabled={leaving}
          aria-label="Voltar ao menu"
          data-testid="free-duel-back"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Voltar ao menu</span>
        </button>
        <h1 id="free-duel-title" className="screen-title">FREE DUEL</h1>
      </header>

      <section className="free-duel-screen__content" aria-labelledby="free-duel-title">
        <p className="free-duel-screen__eyebrow">MODO DE JOGO</p>
        <div className="free-duel-screen__rule" aria-hidden="true"><span /></div>
        <p className="free-duel-screen__caption">DUELISTAS DISPONÍVEIS</p>

        <div className="free-duel-screen__roster" data-testid="free-duel-roster">
          {ionaUnlocked && <button
            type="button"
            className="free-duelist-card"
            onClick={() => leaveTo(() => onSelectDuelist(40), true)}
            data-testid="free-duel-iona"
            aria-label={`Iniciar duelo contra Iona, Demônio. Derrotada ${ionaDefeatCount} ${ionaDefeatCount === 1 ? 'vez' : 'vezes'}`}
          >
            <span className="free-duelist-card__portrait">
              <img src="/assets/portraits/iona-demon-centered.webp" alt="" draggable={false} />
            </span>
            <span className="free-duelist-card__copy">
              <strong>IONA</strong>
              <small>DEMÔNIO · SENHORA DOS MORTOS</small>
            </span>
            <span
              className="free-duelist-card__wins"
              data-testid="free-duel-iona-defeats"
              aria-hidden="true"
            >
              {ionaDefeatCount}
            </span>
            <img className="free-duelist-card__action" src={ATTACK_ICON} alt="" aria-hidden="true" draggable={false} />
          </button>}

          {simonUnlocked && (
            <button
              type="button"
              className="free-duelist-card"
              onClick={() => leaveTo(() => onSelectDuelist(1), true)}
              data-testid="free-duel-simon"
              aria-label={`Iniciar duelo contra Simon Muran. Derrotado ${simonDefeatCount} ${simonDefeatCount === 1 ? 'vez' : 'vezes'}`}
            >
              <span className="free-duelist-card__portrait">
                <img src="/assets/portraits/simon-muran-centered.webp" alt="" draggable={false} />
              </span>
              <span className="free-duelist-card__copy">
                <strong>SIMON MURAN</strong>
                <small>CONSELHEIRO DO REINO</small>
              </span>
              <span
                className="free-duelist-card__wins"
                data-testid="free-duel-simon-defeats"
                aria-hidden="true"
              >
                {simonDefeatCount}
              </span>
              <img className="free-duelist-card__action" src={ATTACK_ICON} alt="" aria-hidden="true" draggable={false} />
            </button>
          )}

          {royalGuardUnlocked && (
            <button
              type="button"
              className="free-duelist-card"
              onClick={() => leaveTo(() => onSelectDuelist(ROYAL_GUARD_DUELIST_ID), true)}
              data-testid="free-duel-royal-guard"
              aria-label={`Iniciar duelo contra o Guarda Real. Derrotado ${royalGuardDefeatCount} ${royalGuardDefeatCount === 1 ? 'vez' : 'vezes'}`}
            >
              <span className="free-duelist-card__portrait">
                <img src="/assets/portraits/royal-guard-centered.webp" alt="" draggable={false} />
              </span>
              <span className="free-duelist-card__copy">
                <strong>GUARDA REAL</strong>
                <small>PROTETOR DO PALÁCIO</small>
              </span>
              <span
                className="free-duelist-card__wins"
                data-testid="free-duel-royal-guard-defeats"
                aria-hidden="true"
              >
                {royalGuardDefeatCount}
              </span>
              <img className="free-duelist-card__action" src={ATTACK_ICON} alt="" aria-hidden="true" draggable={false} />
            </button>
          )}

          {dartzUnlocked && (
            <button
              type="button"
              className="free-duelist-card"
              onClick={() => leaveTo(() => onSelectDuelist(DARTZ_DUELIST_ID), true)}
              data-testid="free-duel-dartz"
              aria-label={`Iniciar duelo contra Dartz, Rei de Atlântida. Derrotado ${dartzDefeatCount} ${dartzDefeatCount === 1 ? 'vez' : 'vezes'}`}
            >
              <span className="free-duelist-card__portrait">
                <img src="/assets/portraits/dartz-centered.webp" alt="" draggable={false} />
              </span>
              <span className="free-duelist-card__copy">
                <strong>DARTZ</strong>
                <small>REI DE ATLÂNTIDA</small>
              </span>
              <span
                className="free-duelist-card__wins"
                data-testid="free-duel-dartz-defeats"
                aria-hidden="true"
              >
                {dartzDefeatCount}
              </span>
              <img className="free-duelist-card__action" src={ATTACK_ICON} alt="" aria-hidden="true" draggable={false} />
            </button>
          )}

          {!hasAvailableDuelists && (
            <div className="free-duel-screen__empty" data-testid="free-duel-empty-state">
              <span className="free-duel-screen__empty-mark" aria-hidden="true">◇</span>
              <p>NENHUM DUELISTA LIBERADO</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
