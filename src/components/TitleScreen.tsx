import { useEffect, useRef, useState, type ReactNode } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';
import { useRememberedState } from '../ui/useScreenMemory';
import { TempleOrbBackdrop } from './TempleOrbBackdrop';
import { PyramidOrbBackdrop } from './PyramidOrbBackdrop';
import { OrbExit } from './ExitLoading';
import { ChevronLeft, ChevronRight } from '../ui/icons';
import '../mobile-menu.css';

const MOBILE_MENU_QUERY = '(max-width: 767px) and (orientation: portrait)';

/** Layout compacto de celular (retrato). No desktop e nos testes de renderização continua o carrossel circular. */
function useMobileMenuLayout(): boolean {
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && (window.matchMedia?.(MOBILE_MENU_QUERY).matches ?? false));
  useEffect(() => {
    const query = window.matchMedia?.(MOBILE_MENU_QUERY);
    if (!query) return undefined;
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  return mobile;
}

type MenuOptionId = (typeof MENU_OPTIONS)[number]['id'];
const optionById = (id: MenuOptionId) => MENU_OPTIONS.find((option) => option.id === id)!;

const FEEDBACK_DURATION_MS = 1400;
const ROUTE_EXIT_MS = 260;
const STAGE_EXIT_MS = 240;
/** Duração da sequência completa do templo (TIMING.activateMs da animação): chamas, porta abrindo e luz. */
const DEMO_TEMPLE_SEQUENCE_MS = 3200;
/** Depois da sequência, o templo permanece em loop por este tempo antes de avançar para a próxima tela. */
const DEMO_TEMPLE_LOOP_MS = 2000;
const DEMO_LAUNCH_MS = DEMO_TEMPLE_SEQUENCE_MS + DEMO_TEMPLE_LOOP_MS;
/** EXTRA: ignição completa da pirâmide (TIMING.activateMs da animação). */
const EXTRA_PYRAMID_SEQUENCE_MS = 1700;
/** Depois da ignição, a pirâmide fica em loop (cristal girando, ondas de luz) por mais tempo que a Demo. */
const EXTRA_PYRAMID_LOOP_MS = 3500;
const EXTRA_LAUNCH_MS = EXTRA_PYRAMID_SEQUENCE_MS + EXTRA_PYRAMID_LOOP_MS;
const MENU_OPTIONS = [
  { id: 'demo', label: 'DEMO', subtitle: 'STORY DUEL', icon: '/assets/menu/icons/demo.webp' },
  { id: 'campaign', label: 'CAMPAIGN', subtitle: 'COMING SOON', icon: '/assets/menu/icons/campaign.webp' },
  { id: 'free-duel', label: 'FREE DUEL', subtitle: 'CUSTOM MATCH', icon: '/assets/menu/icons/free-duel.webp' },
  { id: 'online', label: 'PVP ONLINE', subtitle: 'REAL DUELISTS', icon: '/assets/menu/icons/online.webp' },
  { id: 'deck', label: 'DECK', subtitle: 'CARD LABORATORY', icon: '/assets/menu/icons/deck.webp' },
  { id: 'card-shop', label: 'CARD SHOP', subtitle: 'SPEND YOUR STARS', icon: '/assets/menu/icons/card-shop.webp' },
  { id: 'settings', label: 'CONFIGURAÇÕES', subtitle: 'SYSTEM SETTINGS', icon: '/assets/menu/icons/settings.webp' },
  { id: 'special-events', label: 'EXTRA', subtitle: 'ANCIENT MYSTERIES', icon: '/assets/menu/icons/special-events.webp' },
  { id: 'oracle', label: 'ORACLE', subtitle: 'COMING SOON', icon: '/assets/menu/icons/oracle.webp' },
  { id: 'logout', label: 'SAIR', subtitle: 'ENCERRAR SESSÃO', icon: '/assets/menu/icons/logout.webp' },
] as const;

/** Tela única de entrada: autenticação e menu principal compartilham cenário e título. */
export function TitleScreen({ onStart, onDeck, onOpenFreeDuel, onOpenSpecialEvents, onOpenOnline, onOpenCardShop, onOpenSettings, onLogout, entering = false, authContent = null }: {
  onStart: () => void;
  onDeck: () => void;
  onOpenFreeDuel: () => void;
  onOpenSpecialEvents: () => void;
  onOpenOnline?: () => void;
  onOpenCardShop?: () => void;
  onOpenSettings?: () => void;
  onLogout?: () => void;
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
  // Lembra a opção selecionada: ao voltar de uma seção, o menu reabre onde o jogador estava.
  const [selectedOption, setSelectedOption] = useRememberedState('menu', 'selectedOption', 0);
  const [selectionDirection, setSelectionDirection] = useState<'next' | 'previous'>('next');
  const [leavingTarget, setLeavingTarget] = useState<'deck' | 'free-duel' | 'online' | 'settings' | 'card-shop' | null>(null);
  const [launching, setLaunching] = useState<'demo' | 'special-events' | null>(null);
  const optionLaunching = launching !== null;
  const [exiting, setExiting] = useState(false);
  const navigatingRef = useRef(false);
  const feedbackTimer = useRef<number | null>(null);
  const exitTimer = useRef<number | null>(null);

  useEffect(() => {
    // Pré-carrega os ícones do orbe para a troca entre opções não piscar.
    MENU_OPTIONS.forEach((option) => { const img = new Image(); img.src = option.icon; });
  }, []);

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

  function navigate(action: () => void, target?: 'deck' | 'free-duel' | 'online' | 'settings' | 'card-shop') {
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

  function launchDemo() {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    setLaunching('demo');
    exitTimer.current = window.setTimeout(onStart, DEMO_LAUNCH_MS);
  }

  /** EXTRA: a pirâmide acende e, depois da sequência e do loop, abre os eventos especiais. */
  function launchSpecialEvents() {
    if (navigatingRef.current) return;
    navigatingRef.current = true;
    setLaunching('special-events');
    exitTimer.current = window.setTimeout(onOpenSpecialEvents, EXTRA_LAUNCH_MS);
  }

  function changeOption(direction: 'next' | 'previous') {
    if (exiting) return;
    if (navigatingRef.current) return;
    setSelectionDirection(direction);
    setSelectedOption((current) => (current + (direction === 'next' ? 1 : MENU_OPTIONS.length - 1)) % MENU_OPTIONS.length);
  }

  function activateSelectedOption() {
    return activateOption(MENU_OPTIONS[selectedOption].id);
  }

  function activateOption(id: MenuOptionId) {
    const option = optionById(id);
    if (option.id === 'demo') return launchDemo();
    if (option.id === 'campaign' || option.id === 'oracle') return showComingSoonNotice();
    if (option.id === 'card-shop') return onOpenCardShop ? navigate(onOpenCardShop, 'card-shop') : undefined;
    if (option.id === 'free-duel') return navigate(onOpenFreeDuel, 'free-duel');
    if (option.id === 'online') return onOpenOnline ? navigate(onOpenOnline, 'online') : undefined;
    if (option.id === 'deck') return navigate(onDeck, 'deck');
    if (option.id === 'settings') return onOpenSettings ? navigate(onOpenSettings, 'settings') : undefined;
    if (option.id === 'logout') {
      if (isMobileLayout) { onLogout?.(); return undefined; }
      if (onLogout && !exiting) setExiting(true);
      return undefined;
    }
    return launchSpecialEvents();
  }

  const isMobileLayout = useMobileMenuLayout();
  const selectedIconSrc = MENU_OPTIONS[selectedOption].icon;

  return (
    <main
      className={`main-menu-screen${isEntering ? ' is-entering' : ''}${isAuth ? ' is-auth' : ''}${isMobileLayout && !isAuth ? ' is-mobile-layout' : ''}${isEntering || isAuth || swappedRef.current ? ' is-animated' : ''}${leavingTarget ? ` is-leaving is-${leavingTarget}-leaving` : ''}${optionLaunching ? ' is-option-launching' : ''}${exiting ? ' is-exiting' : ''}`}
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
              {isAuth ? lastAuthRef.current : isMobileLayout ? (
                <MobileMenu
                  launching={launching}
                  disabled={leavingTarget !== null || optionLaunching}
                  onSelect={activateOption}
                />
              ) : (
                <nav className={`main-menu__circular-nav is-${selectionDirection}`} aria-label="Navegação principal" data-menu-order={MENU_OPTIONS.map(({ id }) => id).join(',')}>
                  <div className="main-menu__orb-wrap">
                    <span className="main-menu__orb-halo" aria-hidden="true" />
                    <button type="button" className="main-menu__nav-arrow main-menu__nav-arrow--previous" onClick={() => changeOption('previous')} aria-label="Opção anterior" data-testid="menu-previous">
                      <ChevronLeft size={25} strokeWidth={1.4} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      key={MENU_OPTIONS[selectedOption].id}
                      className={`main-menu__orb-option is-${MENU_OPTIONS[selectedOption].id}${optionLaunching ? ' is-launching' : ''}${exiting ? ' is-exiting' : ''}`}
                      onClick={activateSelectedOption}
                      disabled={leavingTarget !== null}
                      data-testid={`menu-${MENU_OPTIONS[selectedOption].id}`}
                      data-action={MENU_OPTIONS[selectedOption].id === 'demo' ? 'start-battle' : undefined}
                      aria-label={`Selecionar ${MENU_OPTIONS[selectedOption].label}`}
                      aria-busy={optionLaunching || exiting || undefined}
                    >
                      {exiting ? <OrbExit onDone={() => onLogout?.()} /> : null}
                      {MENU_OPTIONS[selectedOption].id === 'demo' ? <TempleOrbBackdrop active={launching === 'demo'} /> : null}
                      {MENU_OPTIONS[selectedOption].id === 'special-events' ? <PyramidOrbBackdrop active={launching === 'special-events'} /> : null}
                      <img className="main-menu__orb-mark" src={selectedIconSrc} width={192} height={192} alt="" aria-hidden="true" decoding="async" draggable={false} />
                      <span className="main-menu__orb-kicker">OPÇÃO {String(selectedOption + 1).padStart(2, '0')} / {String(MENU_OPTIONS.length).padStart(2, '0')}</span>
                      <strong>{MENU_OPTIONS[selectedOption].label}</strong>
                      <small>{MENU_OPTIONS[selectedOption].subtitle}</small>
                    </button>
                    <button type="button" className="main-menu__nav-arrow main-menu__nav-arrow--next" onClick={() => changeOption('next')} aria-label="Próxima opção" data-testid="menu-next">
                      <ChevronRight size={25} strokeWidth={1.4} aria-hidden="true" />
                    </button>
                  </div>
                </nav>
              )}
            </div>
          </div>
        </section>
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

const MOBILE_DOCK: readonly MenuOptionId[] = ['campaign', 'deck', 'card-shop'];
const LOCKED: readonly MenuOptionId[] = ['campaign', 'oracle'];

/** Menu principal para celular: destaque da história, modos de duelo em cartões e barra de atalhos inferior. */
function MobileMenu({ launching, disabled, onSelect }: { launching: 'demo' | 'special-events' | null; disabled: boolean; onSelect: (id: MenuOptionId) => void }) {
  const demo = optionById('demo');
  const freeDuel = optionById('free-duel');
  const online = optionById('online');
  const extra = optionById('special-events');
  return (
    <nav className="mmenu" aria-label="Navegação principal" data-testid="mobile-menu">
      <div className="mmenu__utilities">
        {(['oracle', 'settings', 'logout'] as const).map((id) => (
          <button key={id} type="button" className={`mmenu__util is-${id}`} onClick={() => onSelect(id)} disabled={disabled} aria-label={id === 'oracle' ? 'ORACLE (em breve)' : optionById(id).label} data-testid={`mobile-menu-${id}`}>
            <img src={optionById(id).icon} alt="" width={28} height={28} draggable={false} decoding="async" />
          </button>
        ))}
      </div>

      <button type="button" className={`mmenu__hero${launching === 'demo' ? ' is-launching' : ''}`} onClick={() => onSelect('demo')} disabled={disabled} data-testid="mobile-menu-demo" data-action="start-battle" aria-label={`Selecionar ${demo.label}`}>
        {launching === 'demo' ? <TempleOrbBackdrop active /> : <span className="mmenu__hero-sheen" aria-hidden="true" />}
        <img className="mmenu__hero-icon" src={demo.icon} alt="" width={96} height={96} draggable={false} decoding="async" />
        <span className="mmenu__hero-copy">
          <small>MODO HISTÓRIA</small>
          <strong>{demo.label}</strong>
          <em>{demo.subtitle}</em>
        </span>
      </button>

      <div className="mmenu__duels">
        {[freeDuel, online].map((option) => (
          <button key={option.id} type="button" className={`mmenu__tile is-${option.id}`} onClick={() => onSelect(option.id)} disabled={disabled} data-testid={`mobile-menu-${option.id}`} aria-label={`Selecionar ${option.label}`}>
            <img src={option.icon} alt="" width={64} height={64} draggable={false} decoding="async" />
            <strong>{option.label}</strong>
            <small>{option.subtitle}</small>
          </button>
        ))}
      </div>

      <button type="button" className={`mmenu__banner${launching === 'special-events' ? ' is-launching' : ''}`} onClick={() => onSelect('special-events')} disabled={disabled} data-testid="mobile-menu-special-events" aria-label={`Selecionar ${extra.label}`}>
        {launching === 'special-events' ? <PyramidOrbBackdrop active /> : null}
        <img src={extra.icon} alt="" width={52} height={52} draggable={false} decoding="async" />
        <span><strong>{extra.label}</strong><small>{extra.subtitle}</small></span>
        <i aria-hidden="true">›</i>
      </button>

      <div className="mmenu__dock" role="group" aria-label="Atalhos">
        {MOBILE_DOCK.map((id) => {
          const option = optionById(id);
          const locked = LOCKED.includes(id);
          return (
            <button key={id} type="button" className={`mmenu__dock-item${locked ? ' is-locked' : ''}${id === 'campaign' ? ' is-featured' : ''}`} onClick={() => onSelect(id)} disabled={disabled} data-testid={`mobile-menu-${id}`} aria-label={locked ? `${option.label} (em breve)` : `Selecionar ${option.label}`}>
              <img src={option.icon} alt="" width={40} height={40} draggable={false} decoding="async" />
              <span>{option.label}</span>
              {locked ? <em>EM BREVE</em> : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
