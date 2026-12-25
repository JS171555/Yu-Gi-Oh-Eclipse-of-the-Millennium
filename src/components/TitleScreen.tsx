import { useEffect, useRef, useState, type ReactNode } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';
import { SnowFall } from './SnowFall';
import { useAuthStore } from '../store/authStore';
import { selectPendingRequestCount, useFriendsStore } from '../friends/friendsStore';
import { useNewCardsStore } from '../store/newCardsStore';
import { hasUnseenShopCards, useShopAlertStore } from '../store/shopAlertStore';
import { useShopStore } from '../shop/shopStore';
import { StarsBalance } from './shop/StarsBalance';
import { useMediaQuery } from '../ui/hooks';
import { useRememberedState } from '../ui/useScreenMemory';
import { aoTocarBotaoDoMenu } from '../ui/menuSound';
import { iniciarMusicaMenu, pararMusicaMenu } from '../ui/menuMusic';
import { TempleOrbBackdrop } from './TempleOrbBackdrop';
import { PyramidOrbBackdrop } from './PyramidOrbBackdrop';
import { OrbExit } from './ExitLoading';
import { ChevronLeft, ChevronRight } from '../ui/icons';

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
] as const;

const DECK_OPTION = { id: 'deck', label: 'DECK', hint: 'Deck', icon: '/assets/menu/icons/deck.webp' } as const;
const SHOP_OPTION = { id: 'card-shop', label: 'CARD SHOP', hint: 'Card Shop', icon: '/assets/menu/icons/card-shop.webp' } as const;

/** EXTRA fica fora do carrossel: botão de destaque no canto inferior direito. A pirâmide acende no orbe ao abrir. */
const EXTRA_OPTION = { id: 'special-events', label: 'EXTRA', subtitle: 'ANCIENT MYSTERIES', icon: '/assets/menu/icons/special-events.webp' } as const;

/** Ações de conta e sistema: ficam fixas no canto superior direito, fora do carrossel. */
const UTILITY_OPTIONS = [
  { id: 'profile', label: 'PERFIL', hint: 'Perfil', icon: '/assets/menu/icons/profile.webp' },
  { id: 'friends', label: 'AMIGOS', hint: 'Amigos', icon: '/assets/menu/icons/friends.webp' },
  { id: 'oracle', label: 'ORACLE', hint: 'Oracle (em breve)', icon: '/assets/menu/icons/oracle.webp' },
  { id: 'settings', label: 'CONFIGURAÇÕES', hint: 'Configurações', icon: '/assets/menu/icons/settings.webp' },
  { id: 'logout', label: 'SAIR', hint: 'Sair da conta', icon: '/assets/menu/icons/logout.webp' },
] as const;

/** Tela única de entrada: autenticação e menu principal compartilham cenário e título. */
export function TitleScreen({ onStart, onDeck, onOpenFreeDuel, onOpenSpecialEvents, onOpenOnline, onOpenCardShop, onOpenSettings, onOpenProfile, onOpenFriends, onLogout, onOpenChristmasGift, entering = false, authContent = null }: {
  onStart: () => void;
  onDeck: () => void;
  onOpenFreeDuel: () => void;
  onOpenSpecialEvents: () => void;
  onOpenOnline?: () => void;
  onOpenCardShop?: () => void;
  onOpenSettings?: () => void;
  onOpenProfile?: () => void;
  onOpenFriends?: () => void;
  onLogout?: () => void;
  /** Presente de Natal pendente: quando presente, o baú fechado aparece no menu (só decidido pelo servidor, ver christmasGiftStore). */
  onOpenChristmasGift?: () => void;
  /** Entrada suave vinda da logo de abertura. */
  entering?: boolean;
  /** Quando presente, mostra a etapa de autenticação no lugar dos modos de jogo. */
  authContent?: ReactNode;
}) {
  const stage = authContent ? 'auth' : 'menu';
  const [shownStage, setShownStage] = useState(stage);
  const [isEntering] = useState(entering);
  const swappedRef = useRef(false);
  // Entrada suave dos elementos do menu: só na entrada vinda da logo ou quando o login dá lugar ao menu
  // (voltar de outras telas continua sem animar). A classe sai ao terminar, liberando will-change.
  const [reveal, setReveal] = useState(entering && shownStage === 'menu');
  useEffect(() => {
    if (!reveal) return undefined;
    const timer = window.setTimeout(() => setReveal(false), 2000);
    return () => window.clearTimeout(timer);
  }, [reveal]);
  // Trilha do menu: toca enquanto esta tela está montada.
  useEffect(() => {
    iniciarMusicaMenu();
    return () => pararMusicaMenu();
  }, []);
  // Mantém o login montado enquanto a animação de saída acontece.
  const lastAuthRef = useRef<ReactNode>(authContent);
  if (authContent) lastAuthRef.current = authContent;
  const stageLeaving = stage !== shownStage;
  const isAuth = shownStage === 'auth';
  const [showComingSoon, setShowComingSoon] = useState(false);
  // Lembra a opção selecionada: ao voltar de uma seção, o menu reabre onde o jogador estava.
  const [selectedOption, setSelectedOption] = useRememberedState('menu', 'selectedOption', 0);
  // A lista encolheu (configurações, Oracle e sair saíram do carrossel): índices salvos antes disso podem estar fora do intervalo.
  const activeIndex = selectedOption >= 0 && selectedOption < MENU_OPTIONS.length ? selectedOption : 0;
  const [selectionDirection, setSelectionDirection] = useState<'next' | 'previous'>('next');
  const [leavingTarget, setLeavingTarget] = useState<'deck' | 'free-duel' | 'online' | 'settings' | 'card-shop' | 'profile' | 'friends' | null>(null);
  const [launching, setLaunching] = useState<'demo' | 'special-events' | null>(null);
  const optionLaunching = launching !== null;
  const [exiting, setExiting] = useState(false);
  const navigatingRef = useRef(false);
  // Bolinhas vermelhas: Deck (carta nova por drop ou compra) e Shop (carta nova colocada na loja pelo admin).
  const deckAlert = useNewCardsStore((state) => state.deckAlert);
  // Pedidos de amizade recebidos aguardando resposta: a bolinha some quando o jogador responde.
  const friendAlerts = useFriendsStore(selectPendingRequestCount);
  const user = useAuthStore((state) => state.user);
  const shopStatus = useShopStore((state) => state.status);
  const shopStars = useShopStore((state) => state.stars);
  const shopCatalog = useShopStore((state) => state.catalog);
  const refreshShop = useShopStore((state) => state.refresh);
  const seenShopCards = useShopAlertStore((state) => state.seen);
  const shopAlert = !!user && shopStatus === 'ready' && hasUnseenShopCards(shopCatalog.map((item) => item.cardId), seenShopCards);
  const feedbackTimer = useRef<number | null>(null);
  const exitTimer = useRef<number | null>(null);

  useEffect(() => {
    // Sessão encerrada: a tela volta ao login com tudo zerado. Sem isto, o estado "saindo" sobrevivia (o componente não
    // desmonta ao trocar login/menu) e a animação de sair recomeçava sozinha ao entrar como convidado.
    if (!isAuth) return;
    setExiting(false);
    navigatingRef.current = false;
    setLaunching(null);
    setLeavingTarget(null);
  }, [isAuth]);

  useEffect(() => {
    // O catálogo vem do servidor: consulta ao abrir o menu (inclusive depois de recarregar) e ao voltar para a aba.
    if (isAuth || !user) return undefined;
    void refreshShop();
    const onVisible = () => { if (document.visibilityState === 'visible') void refreshShop(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [isAuth, user, refreshShop]);

  useEffect(() => {
    // Pré-carrega os ícones do orbe para a troca entre opções não piscar.
    [...MENU_OPTIONS, ...UTILITY_OPTIONS, EXTRA_OPTION, SHOP_OPTION, DECK_OPTION].forEach((option) => { const img = new Image(); img.src = option.icon; });
  }, []);

  useEffect(() => {
    if (stage === shownStage) return;
    const timer = window.setTimeout(() => {
      swappedRef.current = true;
      setShownStage(stage);
      if (stage === 'menu') setReveal(true);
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

  function navigate(action: () => void, target?: 'deck' | 'free-duel' | 'online' | 'settings' | 'card-shop' | 'profile' | 'friends') {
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
    if (navigatingRef.current || exiting) return;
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
    setSelectedOption(() => (activeIndex + (direction === 'next' ? 1 : MENU_OPTIONS.length - 1)) % MENU_OPTIONS.length);
  }

  function activateSelectedOption() {
    // Saindo da conta: o orbe inteiro fica inerte, nenhum toque pode abrir a opção que está por baixo.
    if (exiting) return undefined;
    const option = MENU_OPTIONS[activeIndex];
    if (option.id === 'demo') return launchDemo();
    if (option.id === 'campaign') return showComingSoonNotice();
    if (option.id === 'free-duel') return navigate(onOpenFreeDuel, 'free-duel');
    if (option.id === 'online') return onOpenOnline ? navigate(onOpenOnline, 'online') : undefined;
    return undefined;
  }

  function openCardShop() {
    if (!onOpenCardShop) return undefined;
    // Tocar no ícone apaga a bolinha: as cartas atuais da loja passam a contar como vistas.
    useShopAlertStore.getState().markSeen(useShopStore.getState().catalog.map((item) => item.cardId));
    return navigate(onOpenCardShop, 'card-shop');
  }

  function activateUtility(id: (typeof UTILITY_OPTIONS)[number]['id']) {
    if (id === 'profile') return onOpenProfile ? navigate(onOpenProfile, 'profile') : undefined;
    if (id === 'friends') return onOpenFriends ? navigate(onOpenFriends, 'friends') : undefined;
    if (id === 'oracle') return showComingSoonNotice();
    if (id === 'settings') return onOpenSettings ? navigate(onOpenSettings, 'settings') : undefined;
    if (onLogout && !exiting && !navigatingRef.current) setExiting(true);
    return undefined;
  }

  // Durante a abertura do EXTRA o orbe vira a pirâmide; fora disso mostra a opção do carrossel.
  const shownOption: { id: string; label: string; subtitle: string; icon: string } = launching === 'special-events' ? EXTRA_OPTION : MENU_OPTIONS[activeIndex];
  const selectedIconSrc = shownOption.icon;

  // Saldo de Stars: renderizado logo abaixo do botão de sair (ver .main-menu__logout-wrap em controls.css).
  // Em retrato no celular o logo aparece: SHOP e EXTRA ficam pendurados nele, acima do menu circular.
  const hangCorners = useMediaQuery('(max-width: 767px) and (orientation: portrait)');
  const starsCounter = isAuth || !user || shopStatus !== 'ready' ? null : (
    <div className="main-menu__stars-slot">
      <StarsBalance stars={shopStars} label="Seu saldo" />
    </div>
  );

  const cornerButtons = (
    <>
          <button
            type="button"
            className="main-menu__corner main-menu__corner--left is-card-shop"
            onClick={openCardShop}
            disabled={leavingTarget !== null || optionLaunching || exiting || !onOpenCardShop}
            aria-label={shopAlert ? 'Card Shop (cartas novas)' : 'Card Shop'}
            data-testid="menu-card-shop"
          >
            <span className="main-menu__corner-ring"><img src={SHOP_OPTION.icon} alt="" width={58} height={58} draggable={false} decoding="async" /><span className="main-menu__corner-label">SHOP</span>{shopAlert ? <i className="main-menu__alert" data-testid="menu-card-shop-alert" aria-hidden="true" /> : null}</span>
          </button>
          <button
            type="button"
            className="main-menu__corner main-menu__corner--right is-special-events"
            onClick={launchSpecialEvents}
            disabled={leavingTarget !== null || optionLaunching || exiting}
            aria-label="Extra: eventos especiais"
            data-testid="menu-special-events"
          >
            <span className="main-menu__corner-ring"><img src={EXTRA_OPTION.icon} alt="" width={58} height={58} draggable={false} decoding="async" /><span className="main-menu__corner-label">EXTRA</span></span>
          </button>
    </>
  );

  return (
    <main
      onClickCapture={aoTocarBotaoDoMenu}
      className={`main-menu-screen${isEntering ? ' is-entering' : ''}${reveal && !isAuth ? ' is-reveal' : ''}${isAuth ? ' is-auth' : ''}${isEntering || isAuth || swappedRef.current ? ' is-animated' : ''}${leavingTarget ? ` is-leaving is-${leavingTarget}-leaving` : ''}${optionLaunching ? ' is-option-launching' : ''}${exiting ? ' is-exiting' : ''}`}
      data-testid={isAuth ? 'auth-screen' : 'main-menu'}
      aria-label={isAuth ? 'Entrada do jogo' : 'Menu principal'}
    >
      <div className="main-menu__landscape main-menu__landscape--hub" aria-hidden="true" />
      <div className="main-menu__vignette main-menu__vignette--hub" aria-hidden="true" />
      <SnowFall />
      {isAuth ? null : (
        <div className="main-menu__utilities main-menu__utilities--left" role="group" aria-label="Deck, perfil, amigos, oracle, configurações e sair">
          <button
            type="button"
            className="main-menu__utility is-deck"
            onClick={() => { useNewCardsStore.getState().clearDeckAlert(); navigate(onDeck, 'deck'); }}
            disabled={leavingTarget !== null || optionLaunching || exiting}
            aria-label={deckAlert ? `${DECK_OPTION.hint} (cartas novas)` : DECK_OPTION.hint}
            data-testid="menu-deck"
          >
            <img src={DECK_OPTION.icon} alt="" width={26} height={26} draggable={false} decoding="async" />
            {deckAlert ? <i className="main-menu__alert" data-testid="menu-deck-alert" aria-hidden="true" /> : null}
          </button>
          {UTILITY_OPTIONS.map((option) => {
            const utilityButton = (
            <button
              key={option.id}
              type="button"
              className={`main-menu__utility is-${option.id}`}
              onClick={() => activateUtility(option.id)}
              disabled={leavingTarget !== null || optionLaunching || exiting || (option.id === 'profile' && !onOpenProfile) || (option.id === 'friends' && !onOpenFriends)}
              aria-label={option.id === 'friends' && friendAlerts > 0 ? `${option.hint} (${friendAlerts} pedido${friendAlerts > 1 ? 's' : ''} pendente${friendAlerts > 1 ? 's' : ''})` : option.hint}
              data-testid={`menu-${option.id}`}
            >
              <img src={option.icon} alt="" width={26} height={26} draggable={false} decoding="async" />
              {option.id === 'oracle' ? <em aria-hidden="true">EM BREVE</em> : null}
              {option.id === 'friends' && friendAlerts > 0 ? <i className="main-menu__alert" data-testid="menu-friends-alert" aria-hidden="true" /> : null}
            </button>
            );
            // O saldo de Stars fica sempre logo abaixo do botão de sair.
            return option.id === 'logout'
              ? <span key={option.id} className="main-menu__logout-wrap">{utilityButton}{starsCounter}</span>
              : utilityButton;
          })}
        </div>
      )}
      {isAuth || hangCorners ? null : cornerButtons}

      {isAuth || !onOpenChristmasGift ? null : (
        <button
          type="button"
          className="main-menu__xmas-gift"
          onClick={onOpenChristmasGift}
          disabled={leavingTarget !== null || optionLaunching || exiting}
          aria-label="Presente de Natal: abrir"
          data-testid="menu-christmas-gift"
        >
          <span className="main-menu__xmas-gift-glow" aria-hidden="true" />
          <img className="main-menu__xmas-gift-chest" src="/assets/intro/millennium-chest/caixa_fechada.webp" alt="" width={64} height={64} draggable={false} decoding="async" />
          <img className="main-menu__xmas-gift-bow" src="/assets/menu/icons/gift-bow.webp" alt="" width={160} height={101} draggable={false} decoding="async" />
          <span className="main-menu__xmas-gift-label">PRESENTE</span>
        </button>
      )}

      <div className="main-menu__layout">
        <section className="main-menu__panel" aria-label={isAuth ? 'Autenticação' : 'Seleção de modos de jogo'}>
          <header className={`main-menu__brand${!isAuth && hangCorners ? ' has-hang' : ''}`}>
            <p className="main-menu__eyebrow">DUEL ACADEMY · 2000 BC</p>
            <h1>
              <img
                src="/assets/menu/duel-title-logo-christmas.webp"
                alt="Yu-Gi-Oh Eclipse of the Millennium"
                decoding="async"
              />
            </h1>
            {!isAuth && hangCorners ? <div className="main-menu__hang">{cornerButtons}</div> : null}
            <p className="main-menu__caption">ENTER THE SHADOWS · WRITE YOUR LEGEND</p>
          </header>
          <div className={`main-menu__stage${stageLeaving ? ' is-stage-leaving' : ''}`} inert={stageLeaving}>
            <div className="main-menu__stage-content" key={shownStage}>
              {isAuth ? lastAuthRef.current : (
                <nav className={`main-menu__circular-nav is-${selectionDirection}`} aria-label="Navegação principal" data-menu-order={MENU_OPTIONS.map(({ id }) => id).join(',')}>
                  <div className="main-menu__orb-wrap">
                    <span className="main-menu__orb-halo" aria-hidden="true" />
                    <button type="button" className="main-menu__nav-arrow main-menu__nav-arrow--previous" onClick={() => changeOption('previous')} aria-label="Opção anterior" data-testid="menu-previous">
                      <ChevronLeft size={25} strokeWidth={1.4} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      key={shownOption.id}
                      className={`main-menu__orb-option is-${shownOption.id}${optionLaunching ? ' is-launching' : ''}${exiting ? ' is-exiting' : ''}`}
                      onClick={launching === 'special-events' || exiting ? undefined : activateSelectedOption}
                      disabled={leavingTarget !== null || exiting}
                      data-testid={`menu-${shownOption.id}`}
                      data-action={shownOption.id === 'demo' ? 'start-battle' : undefined}
                      aria-label={`Selecionar ${shownOption.label}`}
                      aria-busy={optionLaunching || exiting || undefined}
                    >
                      {exiting ? <OrbExit onDone={() => onLogout?.()} /> : null}
                      {shownOption.id === 'demo' ? <TempleOrbBackdrop active={launching === 'demo'} /> : null}
                      {shownOption.id === 'special-events' ? <PyramidOrbBackdrop active={launching === 'special-events'} /> : null}
                      <img className="main-menu__orb-mark" src={selectedIconSrc} width={192} height={192} alt="" aria-hidden="true" decoding="async" draggable={false} />
                      <span className="main-menu__orb-kicker">{shownOption.id === 'special-events' ? 'ESPECIAL' : `OPÇÃO ${String(activeIndex + 1).padStart(2, '0')} / ${String(MENU_OPTIONS.length).padStart(2, '0')}`}</span>
                      <strong>{shownOption.label}</strong>
                      <small>{shownOption.subtitle}</small>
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
