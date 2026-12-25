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

  const roster = [
    { show: ionaUnlocked, key: 'iona', id: 40, name: 'IONA', subtitle: 'DEMÔNIO · SENHORA DOS MORTOS', portrait: '/assets/portraits/iona-demon-centered.webp', count: ionaDefeatCount, label: 'Iona, Demônio', defeated: 'Derrotada' },
    { show: simonUnlocked, key: 'simon', id: 1, name: 'SIMON MURAN', subtitle: 'CONSELHEIRO DO REINO', portrait: '/assets/portraits/simon-muran-centered.webp', count: simonDefeatCount, label: 'Simon Muran', defeated: 'Derrotado' },
    { show: royalGuardUnlocked, key: 'royal-guard', id: ROYAL_GUARD_DUELIST_ID, name: 'GUARDA REAL', subtitle: 'PROTETOR DO PALÁCIO', portrait: '/assets/portraits/royal-guard-centered.webp', count: royalGuardDefeatCount, label: 'o Guarda Real', defeated: 'Derrotado' },
    { show: dartzUnlocked, key: 'dartz', id: DARTZ_DUELIST_ID, name: 'DARTZ', subtitle: 'REI DE ATLÂNTIDA', portrait: '/assets/portraits/dartz-centered.webp', count: dartzDefeatCount, label: 'Dartz, Rei de Atlântida', defeated: 'Derrotado' },
  ].filter((entry) => entry.show);

  return (
    <main
      className={`fd-screen profile-screen${leaving ? ' is-leaving' : ''}`}
      data-testid="free-duel-screen"
      aria-label="Duelo livre"
      onAnimationEnd={handleExitAnimationEnd}
    >
      <div className="profile-screen__backdrop" aria-hidden="true" />
      <div className="profile-shell fd-shell">
        <header className="screen-header profile-header">
          <button
            type="button"
            className="btn-ghost btn-menu-return screen-return fd-back"
            onClick={() => leaveTo(onBack, true)}
            disabled={leaving}
            aria-label="Voltar ao menu"
            data-testid="free-duel-back"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            <span>Voltar ao menu</span>
          </button>
          <h1 id="free-duel-title" className="screen-title profile-heading">FREE DUEL</h1>
        </header>

        <section className="fd-panel" aria-labelledby="free-duel-title">
          <div className="fd-head">
            <h2>Duelistas disponíveis</h2>
            <span className="fd-count" aria-hidden="true">{roster.length}</span>
          </div>

          <div className="fd-list" data-testid="free-duel-roster">
            {roster.map((entry) => (
              <button
                key={entry.key}
                type="button"
                className="free-duelist-card fd-row"
                onClick={() => leaveTo(() => onSelectDuelist(entry.id), true)}
                data-testid={`free-duel-${entry.key}`}
                aria-label={`Iniciar duelo contra ${entry.label}. ${entry.defeated} ${entry.count} ${entry.count === 1 ? 'vez' : 'vezes'}`}
              >
                <span className="free-duelist-card__portrait fd-row__portrait">
                  <img src={entry.portrait} alt="" draggable={false} />
                </span>
                <span className="free-duelist-card__copy fd-row__copy">
                  <strong>{entry.name}</strong>
                  <small>{entry.subtitle}</small>
                </span>
                <span
                  className="free-duelist-card__wins fd-row__wins"
                  data-testid={`free-duel-${entry.key}-defeats`}
                  data-label="Vitórias"
                  aria-hidden="true"
                >
                  {entry.count}
                </span>
                <img className="free-duelist-card__action fd-row__action" src={ATTACK_ICON} alt="" aria-hidden="true" draggable={false} />
              </button>
            ))}

            {roster.length === 0 && (
              <div className="free-duel-screen__empty fd-empty" data-testid="free-duel-empty-state">
                <span aria-hidden="true">◇</span>
                <p>NENHUM DUELISTA LIBERADO</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
