import { precarregarSomApresentacao } from './ui/duelEntrySound';
import { AVANCO_CARTA_S, PASSO_DISTRIBUICAO_S, precarregarSonsDoDuelo, somCartaNaMao } from './ui/duelSfx';
import { definirMusica, musicaDaTela, SAIDA_DUELO_S } from './ui/menuMusic';
import { instalarSomVoltar } from './ui/backSound';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Arena } from './components/Arena';
import { DARTZ_DUEL_SCENERY, IONA_DUEL_SCENERY } from './components/ArenaScenery';
import { DartzStarrySky } from './components/DartzStarrySky';
import { DeckEditor } from './components/DeckEditor';
import { DuelEntry } from './components/DuelEntry';
import { FreeDuelScreen } from './components/FreeDuelScreen';
import { GameSplash } from './components/GameSplash';
import { BootIntroScreen, type BootIntroVariant } from './components/BootIntroScreen';
import { IonaTransformation } from './components/IonaTransformation';
import { SimonIntro } from './components/SimonIntro';
import { SpecialEventsScreen } from './components/SpecialEventsScreen';
import { DeckShopScreen } from './components/shop/DeckShopScreen';
import { TitleScreen } from './components/TitleScreen';
import { OnlinePvpScreen } from './components/OnlinePvpScreen';
import { DuelErrorBoundary } from './components/DuelErrorBoundary';
import { SettingsScreen } from './components/SettingsScreen';
import { ProfileScreen } from './components/ProfileScreen';
import { ProfileNameGate } from './components/profile/ProfileNameGate';
import { FriendsScreen } from './components/friends/FriendsScreen';
import { PublicProfileScreen } from './components/friends/PublicProfileScreen';
import { DuelInviteLayer } from './components/friends/DuelInviteLayer';
import { useFriendsBootstrap } from './friends/useFriendsBootstrap';
import { AuthPanel } from './components/AuthPanel';
import { MillenniumWelcomeScreen } from './components/MillenniumWelcomeScreen';
import { ChristmasGiftScreen } from './components/ChristmasGiftScreen';
import { useChristmasGiftStore } from './gift/christmasGiftStore';
import { SIMON_POST_DUEL_DIALOGUES } from './data/simonIntro';
import { ROYAL_GUARD_INTRO_DIALOGUES } from './data/royalGuardIntro';
import { DemoFinale, type DemoFinaleDestino } from './components/DemoFinale';
import { IONA_INTRO_DIALOGUES, IONA_REDEMPTION_DIALOGUES } from './data/ionaIntro';
import { DARTZ_INTRO_DIALOGUES, DARTZ_INTRO_PROMPT, DARTZ_INTRO_TITLE } from './data/dartzIntro';
import { DARTZ_DUELIST_ID, IONA_DUELIST_ID, ROYAL_GUARD_DUELIST_ID } from './data';
import { getOpponentPortraitSrc } from './ui/duelistPortraits';
import { FIRST_OPPONENT_ID, useGameStore } from './store/gameStore';
import { startNewDuel } from './ui/actions';
import { getDartzDefeatCount, hasDefeatedDartz, recordDartzVictory, getIonaDefeatCount, getRoyalGuardDefeatCount, getSimonDefeatCount, hasCompletedMillenniumWelcome, hasDefeatedIona, hasDefeatedRoyalGuard, hasDefeatedSimon, markMillenniumWelcomeComplete, recordIonaVictory, recordRoyalGuardVictory, recordSimonVictory } from './ui/freeDuelProgress';
import { getDuelReturnStep, shouldShowDartzEpilogue, shouldShowDemoFinale, shouldShowIonaRedemptionDialogue, shouldShowSimonPostDuelDialogue, type DuelOrigin } from './ui/storyFlow';
import { useUiStore } from './ui/uiStore';
import { useAuthStore } from './store/authStore';
import { forgetAllScreens, forgetScreen, popHistory, pushHistory } from './ui/navigationHistory';
import { useScrollMemory } from './ui/useScreenMemory';

type EntryPhase = 'idle' | 'duelists' | 'field' | 'scene' | 'lp';
type OpeningStep = 'splash' | 'intro-video' | 'auth' | 'welcome' | 'menu' | 'settings' | 'profile' | 'friends' | 'public-profile' | 'special-events' | 'card-shop' | 'christmas-gift' | 'deck' | 'free-duel' | 'online' | 'simon' | 'iona-intro' | 'simon-post-duel' | 'royal-guard-dialogue' | 'iona-post-duel' | 'dartz-intro' | 'dartz-post-duel' | 'demo-finale';

const SIMON_RESULT_HOLD_MS = 3_000;
const POST_DUEL_TRANSITION_SWAP_MS = 900;
const POST_DUEL_TRANSITION_FALLBACK_MS = 2_300;
const IONA_RESULT_HOLD_MS = 3_000;
const DARTZ_RESULT_HOLD_MS = 3_000;
const DEMO_FINALE_RESULT_HOLD_MS = 3_000;

/** Fluxo inicial e telas do menu; o Free Duel reutiliza o fluxo normal de duelo. */
/** Aplicação + camada global de convites de duelo (aparece sobre qualquer tela do menu). */
export function App() {
  return (
    <>
      <AppScreens />
      <DuelInviteLayer />
    </>
  );
}

function AppScreens() {
  const initAuth = useAuthStore((s) => s.init);
  const authUser = useAuthStore((s) => s.user);
  const authView = useAuthStore((s) => s.authView);
  const authSyncState = useAuthStore((s) => s.syncState);
  const authDataRevision = useAuthStore((s) => s.dataRevision);
  const game = useGameStore((s) => s.game);
  const online = useGameStore((s) => s.online);
  const onlineRematchStatus = useGameStore((s) => s.onlineRematchStatus);
  const onlineRanked = useGameStore((s) => s.onlineRanked);
  const onlineRematchAccepted = useGameStore((s) => s.onlineRematchAccepted);
  const onlineRematchAcceptedCount = useGameStore((s) => s.onlineRematchAcceptedCount);
  const acceptRematch = useGameStore((s) => s.acceptRematch);
  const onlineRevision = useGameStore((s) => s.onlineRevision);
  const onlineMatchSeq = useGameStore((s) => s.onlineMatchSeq);
  const [openingStep, setOpeningStepState] = useState<OpeningStep>('splash');
  // Espelho síncrono da etapa atual + pilha de onde o jogador veio (para o "Voltar").
  const openingStepRef = useRef<OpeningStep>('splash');
  const navStackRef = useRef<OpeningStep[]>([]);
  const setOpeningStep = useCallback((next: OpeningStep) => {
    openingStepRef.current = next;
    if (next === 'menu') navStackRef.current = [];
    setOpeningStepState(next);
  }, []);
  const [introVariant, setIntroVariant] = useState<BootIntroVariant>('desktop');
  const [playerEntryRequested, setPlayerEntryRequested] = useState(false);
  const menuEnteredRef = useRef(false);
  const [simonUnlocked, setSimonUnlocked] = useState(() => hasDefeatedSimon());
  const [simonDefeatCount, setSimonDefeatCount] = useState(() => getSimonDefeatCount());
  const [ionaUnlocked, setIonaUnlocked] = useState(() => hasDefeatedIona());
  const [ionaDefeatCount, setIonaDefeatCount] = useState(() => getIonaDefeatCount());
  const [royalGuardUnlocked, setRoyalGuardUnlocked] = useState(() => hasDefeatedRoyalGuard());
  const [royalGuardDefeatCount, setRoyalGuardDefeatCount] = useState(() => getRoyalGuardDefeatCount());
  const [dartzUnlocked, setDartzUnlocked] = useState(() => hasDefeatedDartz());
  const [dartzDefeatCount, setDartzDefeatCount] = useState(() => getDartzDefeatCount());
  const [firstDartzVictory, setFirstDartzVictory] = useState(false);
  const dartzPostDuelReturnStepRef = useRef<'menu' | 'free-duel'>('menu');
  const [firstIonaVictory, setFirstIonaVictory] = useState(false);
  const [ionaTransformationActive, setIonaTransformationActive] = useState(false);
  const victoryRecordedForCurrentGame = useRef(false);
  const duelOriginRef = useRef<DuelOrigin>(null);
  const postDuelTransitionStartedRef = useRef(false);
  const postDuelTransitionFallbackRef = useRef<number | null>(null);
  const ionaTransformationStartedRef = useRef(false);
  const ionaPostDuelReturnStepRef = useRef<'menu' | 'free-duel'>('menu');
  const [entryPhase, setEntryPhase] = useState<EntryPhase>('idle');
  // Última partida PvP cuja apresentação (duelistas → campo → LP) já terminou, por onlineMatchSeq.
  const [presentedMatchSeq, setPresentedMatchSeq] = useState(0);
  const [postDuelTransition, setPostDuelTransition] = useState(false);
  const showSimonPostDuelDialogue = shouldShowSimonPostDuelDialogue(duelOriginRef.current, game);
  const showDartzEpilogue = shouldShowDartzEpilogue(firstDartzVictory, game);
  const showDemoFinale = shouldShowDemoFinale(duelOriginRef.current, game);
  const showIonaRedemptionDialogue = shouldShowIonaRedemptionDialogue(firstIonaVictory, game);

  useEffect(() => { initAuth(); }, [initAuth]);
  useEffect(() => instalarSomVoltar(), []);
  useEffect(() => { precarregarSomApresentacao(); precarregarSonsDoDuelo(); }, []);
  const emDuelo = Boolean(game);
  // apresentação dos duelistas (mesma condição que mostra o DuelEntry) e fim do duelo ficam sem trilha de duelo
  const apresentandoDuelistas = entryPhase === 'duelists' || (online && entryPhase === 'idle' && presentedMatchSeq !== onlineMatchSeq && !game?.winner);
  const duelando = emDuelo && !game?.winner && !apresentandoDuelistas;
  const contraIona = game?.opponentId === IONA_DUELIST_ID;
  useEffect(() => {
    definirMusica(musicaDaTela(openingStep, emDuelo, duelando, contraIona), emDuelo && game?.winner ? SAIDA_DUELO_S : undefined);
    // `game?.winner` só decide a duração do fade; o efeito reage a `duelando`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openingStep, emDuelo, duelando, contraIona]);

  const requestPlayerEntry = useCallback(() => setPlayerEntryRequested(true), []);

  useEffect(() => {
    if (openingStep === 'auth' && authUser && authView !== 'update-password') requestPlayerEntry();
  }, [openingStep, authUser, authView, requestPlayerEntry]);

  useEffect(() => {
    if (!playerEntryRequested || authView === 'update-password') return;
    // Aguarda a hidratação da conta antes de consultar o marcador remoto.
    if (authUser && authSyncState === 'syncing') return;
    setOpeningStep(hasCompletedMillenniumWelcome(authUser?.id) ? 'menu' : 'welcome');
    setPlayerEntryRequested(false);
  }, [playerEntryRequested, authUser?.id, authSyncState, authView]);

  // Presente de Natal: só é consultado no menu, com a conta já hidratada; o servidor decide elegibilidade e resgate.
  const christmasGiftStatus = useChristmasGiftStore((s) => s.status);
  useEffect(() => {
    if (!authUser) { useChristmasGiftStore.getState().reset(); return; }
    if (openingStep !== 'menu' || authSyncState === 'syncing') return;
    void useChristmasGiftStore.getState().refresh(authUser.id);
  }, [openingStep, authUser?.id, authSyncState, authDataRevision]);

  // O progresso é mantido em localStorage por compatibilidade, não num store
  // reativo. Releia-o quando a sessão muda ou quando a conta termina de ser
  // hidratada, para que desbloqueios da conta anterior nunca permaneçam na UI.
  useEffect(() => {
    setSimonUnlocked(hasDefeatedSimon());
    setSimonDefeatCount(getSimonDefeatCount());
    setIonaUnlocked(hasDefeatedIona());
    setIonaDefeatCount(getIonaDefeatCount());
    setRoyalGuardUnlocked(hasDefeatedRoyalGuard());
    setRoyalGuardDefeatCount(getRoyalGuardDefeatCount());
    setDartzUnlocked(hasDefeatedDartz());
    setDartzDefeatCount(getDartzDefeatCount());
  }, [authUser?.id, authDataRevision]);

  useEffect(() => {
    if (openingStep === 'auth' || openingStep === 'menu') menuEnteredRef.current = true;
  }, [openingStep]);

  // Recarregou a página no meio de um duelo PvP: retoma a sala salva nesta aba.
  useEffect(() => {
    if (useGameStore.getState().resumeOnline()) setOpeningStep('online');
  }, []);

  useEffect(() => {
    if (online) return;
    if (!game?.winner) {
      victoryRecordedForCurrentGame.current = false;
      setFirstIonaVictory(false);
      setFirstDartzVictory(false);
      return;
    }
    if (victoryRecordedForCurrentGame.current) return;
    let progressRecorded = false;
    if (recordSimonVictory(game, 'Simon Muran')) {
      setSimonUnlocked(true);
      setSimonDefeatCount((count) => Math.max(count + 1, getSimonDefeatCount()));
      progressRecorded = true;
    }
    const wasIonaFirstVictory = ionaDefeatCount === 0;
    if (recordIonaVictory(game)) {
      setIonaUnlocked(true);
      setIonaDefeatCount((count) => Math.max(count + 1, getIonaDefeatCount()));
      setFirstIonaVictory(wasIonaFirstVictory);
      progressRecorded = true;
    }
    const wasDartzFirstVictory = dartzDefeatCount === 0;
    if (recordDartzVictory(game)) {
      setDartzUnlocked(true);
      setDartzDefeatCount((count) => Math.max(count + 1, getDartzDefeatCount()));
      setFirstDartzVictory(wasDartzFirstVictory);
      progressRecorded = true;
    }
    if (recordRoyalGuardVictory(game)) {
      setRoyalGuardUnlocked(true);
      setRoyalGuardDefeatCount((count) => Math.max(count + 1, getRoyalGuardDefeatCount()));
      progressRecorded = true;
    }
    if (progressRecorded) void useAuthStore.getState().syncNow();
    victoryRecordedForCurrentGame.current = true;
  }, [game, online]);

  useEffect(() => {
    if (!game?.winner) postDuelTransitionStartedRef.current = false;
  }, [game?.winner]);

  // Toda partida PvP nova (sala nova ou revanche) recomeça pela apresentação, mesmo que uma fase da anterior
  // tenha ficado pendurada (oponente saiu, conexão caiu): não depende de quem chamou leaveGame.
  useLayoutEffect(() => {
    if (!onlineMatchSeq) return;
    setEntryPhase('duelists');
  }, [onlineMatchSeq]);

  useEffect(() => {
    if (onlineRematchStatus !== 'starting') return;
    setEntryPhase('duelists');
  }, [onlineRematchStatus]);

  const startDuel = useCallback((duelistId = FIRST_OPPONENT_ID) => {
    setFirstIonaVictory(false);
    setFirstDartzVictory(false);
    setIonaTransformationActive(false);
    ionaTransformationStartedRef.current = false;
    setEntryPhase('duelists');
    startNewDuel(duelistId);
  }, []);
  const enterSimonIntro = useCallback(() => {
    duelOriginRef.current = 'demo';
    setOpeningStep('simon');
  }, []);
  const enterDartzIntro = useCallback(() => {
    duelOriginRef.current = 'dartz-intro';
    setOpeningStep('dartz-intro');
  }, [setOpeningStep]);
  const enterIonaIntro = useCallback(() => {
    duelOriginRef.current = 'iona-intro';
    setOpeningStep('iona-intro');
  }, []);
  /** Abre uma seção do menu lembrando a tela atual, para o "Voltar" reabri-la exatamente. */
  const openSection = useCallback((next: OpeningStep) => {
    navStackRef.current = pushHistory(navStackRef.current, openingStepRef.current);
    forgetScreen(next);
    setOpeningStep(next);
  }, [setOpeningStep]);
  const goBack = useCallback(() => {
    const { step, stack } = popHistory(navStackRef.current, 'menu' as OpeningStep);
    duelOriginRef.current = null;
    setOpeningStep(step);
    navStackRef.current = stack;
  }, [setOpeningStep]);
  const enterSpecialEvents = useCallback(() => {
    openSection('special-events');
  }, [openSection]);
  const enterCardShop = useCallback(() => {
    openSection('card-shop');
  }, [openSection]);
  const enterChristmasGift = useCallback(() => {
    openSection('christmas-gift');
  }, [openSection]);
  const enterRoyalGuardDialogue = useCallback(() => {
    if (postDuelTransitionFallbackRef.current !== null) {
      window.clearTimeout(postDuelTransitionFallbackRef.current);
      postDuelTransitionFallbackRef.current = null;
    }
    setPostDuelTransition(false);
    duelOriginRef.current = 'royal-guard-story';
    setOpeningStep('royal-guard-dialogue');
  }, []);
  const startIonaDuel = useCallback(() => {
    duelOriginRef.current = 'iona-intro';
    startDuel(IONA_DUELIST_ID);
  }, [startDuel]);
  const startDartzDuel = useCallback(() => {
    duelOriginRef.current = 'dartz-intro';
    startDuel(DARTZ_DUELIST_ID);
  }, [startDuel]);
  const startDartzPostDuel = useCallback(() => {
    if (!showDartzEpilogue) return;
    dartzPostDuelReturnStepRef.current = duelOriginRef.current === 'free-duel' ? 'free-duel' : 'menu';
    duelOriginRef.current = null;
    useGameStore.getState().leaveGame();
    setEntryPhase('idle');
    setOpeningStep('dartz-post-duel');
  }, [showDartzEpilogue, setOpeningStep]);
  const finishDartzPostDuel = useCallback(() => {
    setFirstDartzVictory(false);
    setOpeningStep(dartzPostDuelReturnStepRef.current);
  }, [setOpeningStep]);
  const startDemoFinale = useCallback(() => {
    if (!showDemoFinale) return;
    duelOriginRef.current = null;
    useGameStore.getState().leaveGame();
    setEntryPhase('idle');
    setOpeningStep('demo-finale');
  }, [showDemoFinale, setOpeningStep]);
  const startRoyalGuardDuel = useCallback(() => {
    duelOriginRef.current = 'royal-guard-story';
    startDuel(ROYAL_GUARD_DUELIST_ID);
  }, [startDuel]);
  const startFreeDuel = useCallback((duelistId: number) => {
    duelOriginRef.current = 'free-duel';
    startDuel(duelistId);
  }, [startDuel]);
  const enterDeckEditor = useCallback(() => {
    duelOriginRef.current = null;
    openSection('deck');
  }, [openSection]);
  const enterFreeDuel = useCallback(() => {
    duelOriginRef.current = null;
    openSection('free-duel');
  }, [openSection]);
  const finishDemoFinale = useCallback((destino: DemoFinaleDestino) => {
    setOpeningStep('menu');
    if (destino === 'special-events') openSection('special-events');
    else if (destino === 'free-duel') enterFreeDuel();
  }, [setOpeningStep, openSection, enterFreeDuel]);
  const enterOnline = useCallback(() => {
    duelOriginRef.current = null;
    openSection('online');
  }, [openSection]);
  const enterSettings = useCallback(() => {
    openSection('settings');
  }, [openSection]);
  const enterProfile = useCallback(() => {
    openSection('profile');
  }, [openSection]);
  const [publicProfileId, setPublicProfileId] = useState<string | null>(null);
  const enterFriends = useCallback(() => {
    openSection('friends');
  }, [openSection]);
  const openPublicProfile = useCallback((publicId: string) => {
    setPublicProfileId(publicId);
    openSection('public-profile');
  }, [openSection]);
  // Amigos: perfil público, tempo real/presença e entrada na sala quando um desafio é aceito.
  useFriendsBootstrap(enterOnline);
  const logout = useCallback(async () => {
    await useAuthStore.getState().signOut();
    forgetAllScreens();
    setOpeningStep('auth');
  }, [setOpeningStep]);
  const backToMenu = useCallback(() => {
    duelOriginRef.current = null;
    setOpeningStep('menu');
  }, []);
  const completeWelcome = useCallback(() => {
    const userId = useAuthStore.getState().user?.id;
    markMillenniumWelcomeComplete(userId);
    if (userId) void useAuthStore.getState().syncNow();
  }, []);
  const returnToMenu = useCallback(() => {
    const currentGame = useGameStore.getState().game;
    const returnStep = getDuelReturnStep(duelOriginRef.current, currentGame);
    duelOriginRef.current = null;
    useGameStore.getState().leaveGame();
    setEntryPhase('idle');
    setOpeningStep(returnStep);
  }, []);
  const returnToOnline = useCallback(() => {
    useGameStore.getState().leaveGame();
    setEntryPhase('idle');
    setOpeningStep('online');
  }, []);
  const startSimonPostDuelTransition = useCallback(() => {
    if (!showSimonPostDuelDialogue || postDuelTransitionStartedRef.current) return;

    postDuelTransitionStartedRef.current = true;
    setPostDuelTransition(true);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (postDuelTransitionFallbackRef.current !== null) {
      window.clearTimeout(postDuelTransitionFallbackRef.current);
    }
    postDuelTransitionFallbackRef.current = window.setTimeout(() => {
      postDuelTransitionFallbackRef.current = null;
      setPostDuelTransition(false);
    }, reducedMotion ? 1_000 : POST_DUEL_TRANSITION_FALLBACK_MS);
    window.setTimeout(() => {
      duelOriginRef.current = null;
      useGameStore.getState().leaveGame();
      setEntryPhase('idle');
      setOpeningStep('simon-post-duel');
    }, reducedMotion ? 240 : POST_DUEL_TRANSITION_SWAP_MS);
  }, [showSimonPostDuelDialogue]);
  const startIonaPostDuelTransition = useCallback(() => {
    if (!showIonaRedemptionDialogue || ionaTransformationStartedRef.current) return;
    ionaTransformationStartedRef.current = true;
    setIonaTransformationActive(true);
  }, [showIonaRedemptionDialogue]);
  const finishIonaTransformation = useCallback(() => {
    if (!ionaTransformationStartedRef.current) return;
    ionaPostDuelReturnStepRef.current = duelOriginRef.current === 'free-duel' ? 'free-duel' : 'menu';
    duelOriginRef.current = null;
    useGameStore.getState().leaveGame();
    setEntryPhase('idle');
    setOpeningStep('iona-post-duel');
    setIonaTransformationActive(false);
  }, []);
  const finishIonaPostDuelDialogue = useCallback(() => {
    setOpeningStep(ionaPostDuelReturnStepRef.current);
  }, []);
  const finishDuelistPresentation = useCallback(() => setEntryPhase('field'), []);
  const finishFieldEntry = useCallback(() => setEntryPhase('scene'), []);
  const finishSceneReveal = useCallback(() => {
    const initialHandCount = useGameStore.getState().game?.players.player.hand.length ?? 0;
    if (initialHandCount > 0) {
      useUiStore.getState().setFreshDraw(initialHandCount);
      for (let i = 0; i < initialHandCount; i++) somCartaNaMao.tocar(AVANCO_CARTA_S + i * PASSO_DISTRIBUICAO_S);
    }
    setEntryPhase('lp');
  }, []);
  const finishLpReveal = useCallback(() => {
    setEntryPhase('idle');
    if (useGameStore.getState().online) {
      setPresentedMatchSeq(useGameStore.getState().onlineMatchSeq);
      useGameStore.setState({ onlineRematchStatus: 'idle', onlineRematchAccepted: false, onlineRematchAcceptedCount: 0 });
    }
  }, []);

  const postDuelTransitionLayer = postDuelTransition ? (
    <div
      className="simon-post-duel-transition"
      data-testid="simon-post-duel-transition"
      aria-hidden="true"
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && event.animationName === 'simon-post-duel-crossfade') {
            if (postDuelTransitionFallbackRef.current !== null) {
              window.clearTimeout(postDuelTransitionFallbackRef.current);
              postDuelTransitionFallbackRef.current = null;
            }
            setPostDuelTransition(false);
          }
      }}
    />
  ) : null;

  useScrollMemory(!game && ['menu', 'settings', 'profile', 'friends', 'special-events', 'card-shop', 'deck', 'free-duel', 'online'].includes(openingStep) ? openingStep : null);

  if (game) {
    if (entryPhase === 'duelists' || (online && entryPhase === 'idle' && presentedMatchSeq !== onlineMatchSeq && !game.winner)) {
      return (
        <DuelEntry
          playerName={game.players.player.name}
          opponentName={game.players.opponent.name}
          playerPortraitSrc={online ? '/assets/portraits/yugi-muto-centered.webp' : undefined}
          opponentPortraitSrc={online ? '/assets/portraits/yugi-muto-centered.webp' : getOpponentPortraitSrc(game.opponentId)}
          onComplete={finishDuelistPresentation}
        />
      );
    }
    return (
      <>
        <DuelErrorBoundary resetKey={online ? onlineRevision : game} onReturn={online ? returnToOnline : returnToMenu}>
        <Arena
          onRestart={() => online ? acceptRematch() : startDuel(game.opponentId)}
          onMenu={online ? returnToOnline : returnToMenu}
          resultAutoContinueAfterMs={showSimonPostDuelDialogue
            ? SIMON_RESULT_HOLD_MS
            : showIonaRedemptionDialogue ? IONA_RESULT_HOLD_MS : showDartzEpilogue ? DARTZ_RESULT_HOLD_MS : showDemoFinale ? DEMO_FINALE_RESULT_HOLD_MS : undefined}
          onResultAutoContinue={showSimonPostDuelDialogue
            ? startSimonPostDuelTransition
            : showIonaRedemptionDialogue ? startIonaPostDuelTransition : showDartzEpilogue ? startDartzPostDuel : showDemoFinale ? startDemoFinale : undefined}
          introActive={entryPhase === 'field'}
          onIntroComplete={finishFieldEntry}
          sceneRevealActive={entryPhase === 'scene'}
          onSceneRevealComplete={finishSceneReveal}
          lpRevealActive={entryPhase === 'lp'}
          onLpRevealComplete={finishLpReveal}
          online={online}
          rematchStatus={onlineRanked ? 'idle' : onlineRematchStatus}
          rematchAccepted={onlineRematchAccepted}
          rematchAcceptedCount={onlineRematchAcceptedCount}
          onRematch={onlineRanked ? undefined : acceptRematch}
        />
        </DuelErrorBoundary>
        {postDuelTransitionLayer}
        {ionaTransformationActive ? <IonaTransformation onComplete={finishIonaTransformation} /> : null}
      </>
    );
  }

  if (openingStep === 'splash') return <GameSplash onComplete={() => {
    const isMobile = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
    setIntroVariant(isMobile ? 'mobile' : 'desktop');
    setOpeningStep('intro-video');
  }} />;
  if (openingStep === 'intro-video') return <BootIntroScreen variant={introVariant} onComplete={() => {
    const auth = useAuthStore.getState();
    if (auth.user && auth.authView !== 'update-password') requestPlayerEntry();
    else setOpeningStep('auth');
  }} />;
  if (openingStep === 'welcome') return <MillenniumWelcomeScreen onComplete={completeWelcome} onViewDeck={enterDeckEditor} onBack={backToMenu} />;
  if (openingStep === 'auth' || openingStep === 'menu') {
    // Mesma árvore nas duas etapas: o título não é remontado nem muda de lugar.
    return <>
    <TitleScreen
      authContent={openingStep === 'auth' ? <AuthPanel onGuest={requestPlayerEntry} /> : null}
      onStart={enterSimonIntro} onDeck={enterDeckEditor} onOpenFreeDuel={enterFreeDuel} onOpenSpecialEvents={enterSpecialEvents} onOpenCardShop={enterCardShop} onOpenOnline={enterOnline} onOpenSettings={enterSettings} onOpenProfile={enterProfile} onOpenFriends={enterFriends} onLogout={logout}
      onOpenChristmasGift={openingStep === 'menu' && authUser && christmasGiftStatus === 'available' ? enterChristmasGift : undefined}
      entering={!menuEnteredRef.current}
    />
    {openingStep === 'menu' ? <ProfileNameGate /> : null}
    </>;
  }
  if (openingStep === 'settings') return <SettingsScreen onBack={goBack} onLogout={logout} />;
  if (openingStep === 'profile') return <ProfileScreen onBack={goBack} />;
  if (openingStep === 'friends') return <FriendsScreen onBack={goBack} onOpenProfile={openPublicProfile} />;
  if (openingStep === 'public-profile' && publicProfileId) return <PublicProfileScreen publicId={publicProfileId} onBack={goBack} />;
  if (openingStep === 'special-events') return <SpecialEventsScreen ionaUnlocked={ionaUnlocked} ionaDefeatCount={ionaDefeatCount} dartzUnlocked={dartzUnlocked} dartzDefeatCount={dartzDefeatCount} onBack={goBack} onStartEvent={enterIonaIntro} onStartDartzEvent={enterDartzIntro} />;
  if (openingStep === 'card-shop') return <DeckShopScreen onBack={goBack} />;
  if (openingStep === 'christmas-gift') return <ChristmasGiftScreen onViewDeck={enterDeckEditor} onBack={goBack} />;
  if (openingStep === 'deck') return <DeckEditor onBack={goBack} backLabel={navStackRef.current[navStackRef.current.length - 1] === 'online' ? 'Voltar ao PvP online' : undefined} />;
  if (openingStep === 'free-duel') {
    return <FreeDuelScreen simonUnlocked={simonUnlocked} simonDefeatCount={simonDefeatCount} ionaUnlocked={ionaUnlocked} ionaDefeatCount={ionaDefeatCount} royalGuardUnlocked={royalGuardUnlocked} royalGuardDefeatCount={royalGuardDefeatCount} dartzUnlocked={dartzUnlocked} dartzDefeatCount={dartzDefeatCount} onBack={goBack} onSelectDuelist={startFreeDuel} />;
  }
  if (openingStep === 'online') return <OnlinePvpScreen onBack={goBack} onOpenDeck={enterDeckEditor} onOpenPlayer={(target) => ('me' in target ? enterProfile() : openPublicProfile(target.publicId))} />;
  if (openingStep === 'simon') return <SimonIntro onComplete={startDuel} cinematicEntry />;
  if (openingStep === 'iona-intro') {
    return <SimonIntro
      onComplete={startIonaDuel}
      dialogues={IONA_INTRO_DIALOGUES}
      sceneLabel="Introdução narrativa de Iona"
      dataTestId="iona-intro-dialogue"
      finalPrompt="TOQUE PARA COMEÇAR O DUELO"
      backgroundSrc={IONA_DUEL_SCENERY.desktopSrc}
      mobileBackgroundSrc={IONA_DUEL_SCENERY.mobileSrc}
      characterSrc="/assets/intro/iona.webp"
      chapterTitle="ATLÂNTIDA · MEMÓRIAS ESQUECIDAS"
      variant="iona"
    />;
  }
  if (openingStep === 'dartz-intro') {
    return <SimonIntro
      key="dartz-intro"
      onComplete={startDartzDuel}
      dialogues={DARTZ_INTRO_DIALOGUES}
      sceneLabel="Introdução narrativa de Dartz"
      dataTestId="dartz-intro-dialogue"
      finalPrompt={DARTZ_INTRO_PROMPT}
      backgroundSrc={DARTZ_DUEL_SCENERY.desktopSrc}
      mobileBackgroundSrc={DARTZ_DUEL_SCENERY.mobileSrc}
      characterSrc="/assets/intro/dartz-winter.webp"
      chapterTitle={DARTZ_INTRO_TITLE}
      variant="dartz"
    />;
  }
  if (openingStep === 'demo-finale') return <DemoFinale onComplete={finishDemoFinale} />;
  if (openingStep === 'dartz-post-duel') return <DartzStarrySky onComplete={finishDartzPostDuel} />;
  if (openingStep === 'iona-post-duel') {
    return <SimonIntro
      onComplete={finishIonaPostDuelDialogue}
      dialogues={IONA_REDEMPTION_DIALOGUES}
      sceneLabel="Diálogo de libertação de Iona"
      dataTestId="iona-redemption-dialogue"
      finalPrompt="TOQUE PARA CONTINUAR"
      backgroundSrc={IONA_DUEL_SCENERY.desktopSrc}
      mobileBackgroundSrc={IONA_DUEL_SCENERY.mobileSrc}
      characterSrc="/assets/intro/iona-human.webp"
      characterTone="iona-human"
      chapterTitle="ATLÂNTIDA · A ALMA LIBERTA"
      variant="iona"
    />;
  }
  if (openingStep === 'royal-guard-dialogue') {
    return <SimonIntro
      key="royal-guard-dialogue"
      onComplete={startRoyalGuardDuel}
      dialogues={ROYAL_GUARD_INTRO_DIALOGUES}
      sceneLabel="Diálogo no Corredor Principal do Palácio"
      dataTestId="royal-guard-dialogue"
      finalPrompt="TOQUE PARA INICIAR O DUELO"
      backgroundSrc="/assets/intro/palace-main-corridor-desktop.webp"
      mobileBackgroundSrc="/assets/intro/palace-main-corridor.webp"
      characterSrc="/assets/intro/royal-guard.webp"
      chapterTitle="PALÁCIO · CORREDOR PRINCIPAL"
      variant="royal-guard"
    />;
  }
  return (
    <>
      <SimonIntro
        key="simon-post-duel"
        onComplete={enterRoyalGuardDialogue}
        dialogues={SIMON_POST_DUEL_DIALOGUES}
        sceneLabel="Diálogo após a vitória contra Simon Muran"
        dataTestId="simon-post-duel-dialogue"
        finalPrompt="TOQUE PARA VOLTAR AO MENU"
      />
      {postDuelTransitionLayer}
    </>
  );
}
