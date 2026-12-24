import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useGameStore } from '../store/gameStore';
import { dispatchPlayer } from '../ui/actions';
import { useDelayedResult, useEventFx, useMediaQuery, useOpponentTurn } from '../ui/hooks';
import { useUiStore } from '../ui/uiStore';
import { ArrowLeftRight } from '../ui/icons';
import { ActionPanel } from './ActionPanel';
import { ArenaScenery } from './ArenaScenery';
import { CardView } from './CardView';
import { CenterStrip } from './CenterStrip';
import { CardPreviewOverlay } from './CardPreviewOverlay';
import { DuelistBar } from './DuelistBar';
import { FieldSide } from './FieldSide';
import { Hand } from './Hand';
import { OnlinePeerBanner } from './OnlinePeerBanner';
import { OnlineRecoveryPanel } from './OnlineRecoveryPanel';
import { ResultOverlay } from './ResultOverlay';
import { RaigekiLightningEffect } from './RaigekiLightningEffect';
import { fakeTrapActivation, type FakeTrapEvent } from '../ui/trapFx';
import { SwordsOfRevealingLightEffect } from './SwordsOfRevealingLightEffect';
import type { GameEvent, GameState } from '../types/game';
import type { Terrain } from '../types/field';

const SWORDS_OF_REVEALING_LIGHT_ID = 348;
const RAIGEKI_ID = 337;
const FIELD_ENTRY_FALLBACK_MS = 7_000;

type MagicEvent = Extract<GameEvent, { type: 'magic' }>;

/** Duração do giro (`fx-flip`) antes da animação de ativação de uma magia que estava virada para baixo. */
const SET_SPELL_FLIP_MS = 480;

/** Índice do espaço de magia virada para baixo que acabou de ser ativada (ou null se veio da mão). */
function faceDownSpellSlot(event: MagicEvent, before: GameState | null | undefined, after: GameState | null | undefined): number | null {
  if (!before || !after) return null;
  const was = before.players[event.player].spells;
  const now = after.players[event.player].spells;
  const index = was.findIndex((spell, i) => spell?.faceDown
    && (spell.cardId === event.cardId || spell.cardId === 0)
    && (!now[i] || !now[i]?.faceDown));
  return index >= 0 ? index : null;
}

interface MagicActivation {
  id: number;
  terrain: Terrain | null;
  cardId: number | null;
  magicEvent: MagicEvent | null;
}

interface RaigekiStrike {
  id: number;
  magicEvent: MagicEvent;
}

interface ArenaProps {
  onRestart: () => void;
  onMenu: () => void;
  resultAutoContinueAfterMs?: number;
  onResultAutoContinue?: () => void;
  introActive?: boolean;
  onIntroComplete?: () => void;
  sceneRevealActive?: boolean;
  onSceneRevealComplete?: () => void;
  lpRevealActive?: boolean;
  onLpRevealComplete?: () => void;
  online?: boolean;
  rematchStatus?: 'idle' | 'waiting' | 'starting';
  rematchAccepted?: boolean;
  rematchAcceptedCount?: number;
  onRematch?: () => void;
}

function MagicActivationCinematic({
  activation,
  onComplete,
}: {
  activation: MagicActivation;
  onComplete: (id: number) => void;
}) {
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const timeout = window.setTimeout(() => onCompleteRef.current(activation.id), 5200);
    return () => window.clearTimeout(timeout);
  }, [activation.id]);

  return (
    <div
      className="terrain-transition spell-activation-transition"
      data-terrain-effect={activation.terrain ?? 'magic'}
      data-testid={activation.terrain ? 'terrain-transition' : 'magic-transition'}
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === 'terrain-overlay-life') {
          onCompleteRef.current(activation.id);
        }
      }}
    >
      <div className="terrain-energy-particles">
        {Array.from({ length: 30 }, (_, index) => {
          const isStar = index % 6 === 0;
          const isStreak = index % 4 === 1;
          const size = isStar ? 7 : 3 + (index % 3);
          return (
            <i
              className={`terrain-energy-particle${isStar ? ' is-star' : ''}${isStreak ? ' is-streak' : ''}`}
              key={index}
              style={{
                left: `${7 + ((index * 37) % 86)}%`,
                bottom: `${14 + ((index * 19) % 38)}%`,
                width: `${isStreak ? 2 : size}px`,
                height: `${isStreak ? size * 2.4 : size}px`,
                '--particle-drift': `${((index * 17) % 55) - 27}px`,
                '--particle-duration': `${2.2 + ((index * 7) % 6) / 10}s`,
                '--particle-delay': `${0.7 + ((index * 11) % 13) / 10}s`,
              } as CSSProperties}
            />
          );
        })}
      </div>
      {activation.cardId !== null ? (
        <div className="terrain-spell-card">
          <CardView cardId={activation.cardId} magicMetadataLabel="MAGIC" className="terrain-spell-card-view" />
        </div>
      ) : null}
    </div>
  );
}

function TrapActivationCinematic({
  event,
  id,
  onComplete,
}: {
  event: FakeTrapEvent;
  id: number;
  onComplete: (id: number) => void;
}) {
  const onCompleteRef = useRef(onComplete);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // 1) A carta virada do campo gira para cima e mostra a face (SpellSlot, via trapReveal).
  // 2) A mesma carta sai do espaço e cresce até o centro (mesma cena e tamanho da carta de terreno).
  // A armadilha continua no campo até o fim; só então o estado final (cemitério) é exibido.
  useEffect(() => {
    useUiStore.getState().setTrapReveal({ owner: event.player, slot: event.slot, cardId: event.cardId });
    return () => useUiStore.getState().setTrapReveal(null);
  }, [event]);

  useLayoutEffect(() => {
    const card = cardRef.current;
    const overlay = card?.parentElement;
    const slot = document.querySelector<HTMLElement>(`[data-testid="${event.player}-spell-${event.slot}"]`);
    if (!card || !overlay || !slot) return;
    const from = slot.getBoundingClientRect();
    const area = overlay.getBoundingClientRect();
    const target = card.getBoundingClientRect();
    if (from.width <= 0 || target.width <= 0) return;
    card.style.setProperty('--trap-from-x', `${from.left + from.width / 2 - (area.left + area.width / 2)}px`);
    card.style.setProperty('--trap-from-y', `${from.top + from.height / 2 - (area.top + area.height / 2)}px`);
    card.style.setProperty('--trap-from-scale', String(from.width / target.width));
  }, [event]);

  useEffect(() => {
    const timeout = window.setTimeout(() => onCompleteRef.current(id), 5000);
    return () => window.clearTimeout(timeout);
  }, [id]);

  // Cobre o duelo durante toda a sequência (bloqueia as ações, como nas cartas de terreno) e não escurece nada.
  return (
    <div
      className="terrain-transition trap-activation-transition"
      data-terrain-effect="trap"
      data-testid="trap-transition"
      aria-hidden="true"
      onAnimationEnd={(animation) => {
        if (animation.target === animation.currentTarget && animation.animationName === 'trap-overlay-life') {
          onCompleteRef.current(id);
        }
      }}
    >
      <div className="trap-activation-card" ref={cardRef}>
        <div className="trap-card-burn">
          <CardView cardId={event.cardId} className="terrain-spell-card-view" />
        </div>
        {/* Fogo roxo que consome a carta de baixo para cima antes de ela desaparecer. */}
        <svg className="trap-fire-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <filter id="trap-flame-warp" x="-30%" y="-40%" width="160%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency="0.022 0.011" numOctaves="2" seed="4" result="noise">
              <animate attributeName="baseFrequency" dur="2.4s" values="0.022 0.011;0.03 0.015;0.022 0.011" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="30" xChannelSelector="R" yChannelSelector="B" />
          </filter>
          <filter id="trap-wisp-warp" x="-40%" y="-40%" width="180%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency="0.016 0.008" numOctaves="2" seed="11" result="noise">
              <animate attributeName="baseFrequency" dur="3.1s" values="0.016 0.008;0.024 0.011;0.016 0.008" repeatCount="indefinite" />
            </feTurbulence>
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="54" xChannelSelector="R" yChannelSelector="B" />
          </filter>
        </svg>
        <div className="trap-fire" data-testid="trap-fire" aria-hidden="true">
          <span className="trap-fire__glow" />
          <span className="trap-fire__wisps">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="trap-fire__body">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
      </div>
    </div>
  );
}

function TurnBannerAnchor({ banner }: { banner: { id: number; text: string } }) {
  const anchorRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;

    const updatePosition = () => {
      const board = document.querySelector<HTMLElement>('.duel-board-surface');
      const playerField = board?.querySelector<HTMLElement>('.field-side--player');
      if (!board || !playerField) return;

      const boardRect = board.getBoundingClientRect();
      const playerRect = playerField.getBoundingClientRect();
      const handRect = board.querySelector<HTMLElement>('.hand-zone')?.getBoundingClientRect() ?? null;
      const bannerHeight = anchor.getBoundingClientRect().height;
      const bannerHalfHeight = bannerHeight / 2;
      const handTop = handRect?.top ?? boardRect.bottom;
      const freeSpace = Math.max(0, handTop - playerRect.bottom);
      let centerY = playerRect.bottom + freeSpace / 2;

      if (freeSpace < bannerHeight + 16) {
        centerY = handRect
          ? handTop - bannerHalfHeight - 8
          : Math.min(
              boardRect.bottom - bannerHalfHeight - 8,
              playerRect.bottom + Math.max(28, Math.min(80, boardRect.height * 0.07)),
            );
      }

      anchor.style.left = `${boardRect.left + boardRect.width / 2}px`;
      anchor.style.top = `${centerY}px`;
    };

    updatePosition();
    const board = document.querySelector<HTMLElement>('.duel-board-surface');
    const playerField = board?.querySelector<HTMLElement>('.field-side--player');
    const hand = board?.querySelector<HTMLElement>('.hand-zone');
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(updatePosition);
    if (board) observer?.observe(board);
    if (playerField) observer?.observe(playerField);
    if (hand) observer?.observe(hand);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [banner.id]);

  return (
    <div ref={anchorRef} className="turn-banner-anchor">
      <div key={`banner-${banner.id}`} className="banner pointer-events-none mx-auto w-max rounded-lg border border-gold bg-night/95 px-6 py-2 text-center font-display text-lg font-bold text-gold shadow-lg" role="status">
        {banner.text}
      </div>
    </div>
  );
}

/** Mantém campo, mão e controles visíveis em todas as larguras de tela. */
export function Arena({ onRestart, onMenu, resultAutoContinueAfterMs, onResultAutoContinue, introActive = false, onIntroComplete, sceneRevealActive = false, onSceneRevealComplete, lpRevealActive = false, onLpRevealComplete, online = false, rematchStatus = 'idle', rematchAccepted = false, rematchAcceptedCount = 0, onRematch }: ArenaProps) {
  const storedGame = useGameStore((s) => s.game);
  const prevGame = useGameStore((s) => s.prevGame);
  const lastEvents = useGameStore((s) => s.lastEvents);
  const onlineStatus = useGameStore((s) => s.onlineStatus);
  const onlineError = useGameStore((s) => s.error);
  const onlinePeerStatus = useGameStore((s) => s.onlinePeerStatus);
  const onlinePeerGraceUntil = useGameStore((s) => s.onlinePeerGraceUntil);
  const reward = useGameStore((s) => s.lastReward);
  const toast = useUiStore((s) => s.toast);
  const banner = useUiStore((s) => s.banner);
  const invocationInProgress = useUiStore((s) => s.invocationInProgress);
  const fusionPreviewPhase = useUiStore((s) => s.fusionPreviewPhase);
  const tabletLayout = useMediaQuery('(min-width: 768px)');
  const desktopLayout = useMediaQuery('(min-width: 1280px)');
  const spellActivationSequence = useRef(0);
  const flipRevealRef = useRef(false);
  const prevGameRef = useRef(prevGame);
  prevGameRef.current = prevGame;
  const trapSequence = useRef(0);
  const [spellActivation, setSpellActivation] = useState<MagicActivation | null>(null);
  const [releasedTrapEvent, setReleasedTrapEvent] = useState<FakeTrapEvent | null>(null);
  const [raigekiStrike, setRaigekiStrike] = useState<RaigekiStrike | null>(null);
  const [releasedMagicEvent, setReleasedMagicEvent] = useState<MagicEvent | null>(null);

  // Ícone de "Encerrar turno": gira durante o turno do oponente e só para depois de completar a volta atual.
  const opponentTurnActive = storedGame?.active === 'opponent' && !storedGame.winner;
  const [endTurnSpinning, setEndTurnSpinning] = useState(false);
  useEffect(() => {
    if (opponentTurnActive) {
      setEndTurnSpinning(true);
      return undefined;
    }
    // Rede de segurança: se o ícone não estiver visível, não há evento de volta completa para encerrar o giro.
    const timer = window.setTimeout(() => setEndTurnSpinning(false), 1200);
    return () => window.clearTimeout(timer);
  }, [opponentTurnActive]);
  const currentMagicEvent = lastEvents.find((event): event is MagicEvent => event.type === 'magic') ?? null;
  const isSpellCinematicPending = Boolean(
    (currentMagicEvent && currentMagicEvent !== releasedMagicEvent)
    || (spellActivation?.magicEvent && spellActivation.magicEvent !== releasedMagicEvent),
  );
  // Fake Trap: o campo mostra o estado anterior (armadilha ainda no lugar) até a animação terminar.
  const currentTrapEvent = fakeTrapActivation(lastEvents);
  const isTrapCinematicPending = Boolean(currentTrapEvent && currentTrapEvent !== releasedTrapEvent);
  const trapSequenceId = useMemo(() => ++trapSequence.current, [currentTrapEvent]);
  const isCinematicPending = isSpellCinematicPending || isTrapCinematicPending;
  const game = isCinematicPending && prevGame ? prevGame : storedGame;
  const showResult = useDelayedResult(isCinematicPending ? 6500 : 1500);
  useEventFx(releasedMagicEvent, releasedTrapEvent);
  useOpponentTurn(isCinematicPending);

  const introCompleteRef = useRef(false);
  const sceneRevealCompleteRef = useRef(false);
  const lpRevealCompleteRef = useRef(false);
  const arenaRootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!introActive) return;
    const board = arenaRootRef.current?.querySelector<HTMLElement>('.duel-board-surface');
    if (!board) return;

    const setSquareInsets = () => {
      const width = board.offsetWidth;
      const height = board.offsetHeight;
      if (width <= 0 || height <= 0) return;
      const horizontalInset = Math.max(0, (width - height) / (2 * width)) * 100;
      const verticalInset = Math.max(0, (height - width) / (2 * height)) * 100;
      board.style.setProperty('--duel-entry-square-inset-x', `${horizontalInset}%`);
      board.style.setProperty('--duel-entry-square-inset-y', `${verticalInset}%`);
    };

    setSquareInsets();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(setSquareInsets);
    observer?.observe(board);
    window.addEventListener('resize', setSquareInsets);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', setSquareInsets);
      board.style.removeProperty('--duel-entry-square-inset-x');
      board.style.removeProperty('--duel-entry-square-inset-y');
    };
  }, [introActive]);
  useEffect(() => {
    if (!introActive || !onIntroComplete) {
      introCompleteRef.current = false;
      return;
    }
    introCompleteRef.current = false;
    const timeout = window.setTimeout(() => {
      if (introCompleteRef.current) return;
      introCompleteRef.current = true;
      onIntroComplete();
    }, FIELD_ENTRY_FALLBACK_MS);
    return () => window.clearTimeout(timeout);
  }, [introActive, onIntroComplete]);

  useEffect(() => {
    if (!sceneRevealActive || !onSceneRevealComplete) {
      sceneRevealCompleteRef.current = false;
      return;
    }
    sceneRevealCompleteRef.current = false;
    const timeout = window.setTimeout(() => {
      if (sceneRevealCompleteRef.current) return;
      sceneRevealCompleteRef.current = true;
      onSceneRevealComplete();
    }, 1400);
    return () => window.clearTimeout(timeout);
  }, [sceneRevealActive, onSceneRevealComplete]);

  useEffect(() => {
    if (!lpRevealActive || !onLpRevealComplete) {
      lpRevealCompleteRef.current = false;
      return;
    }
    lpRevealCompleteRef.current = false;
    const timeout = window.setTimeout(() => {
      if (lpRevealCompleteRef.current) return;
      lpRevealCompleteRef.current = true;
      onLpRevealComplete();
    }, 1400);
    return () => window.clearTimeout(timeout);
  }, [lpRevealActive, onLpRevealComplete]);

  useEffect(() => {
    const terrainEvent = lastEvents.find((event) => event.type === 'terrain');
    const magicEvent = lastEvents.find((event): event is MagicEvent => event.type === 'magic') ?? null;
    if (!terrainEvent && !magicEvent) return undefined;
    const start = () => {
      spellActivationSequence.current += 1;
      setSpellActivation({
        id: spellActivationSequence.current,
        terrain: terrainEvent?.terrain ?? null,
        cardId: magicEvent?.cardId ?? null,
        magicEvent,
      });
    };
    // Magia virada para baixo: primeiro gira para mostrar a face (mesmo `fx-flip` da Fake Trap);
    // só depois da rotação a animação de ativação existente começa.
    const flipSlot = magicEvent ? faceDownSpellSlot(magicEvent, prevGameRef.current, useGameStore.getState().game) : null;
    if (!magicEvent || flipSlot === null) { start(); return undefined; }
    useUiStore.getState().setTrapReveal({ owner: magicEvent.player, slot: flipSlot, cardId: magicEvent.cardId });
    flipRevealRef.current = true;
    const timer = window.setTimeout(start, SET_SPELL_FLIP_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastEvents]);

  // A carta revelada fica no campo durante toda a ativação e só então volta ao estado normal.
  useEffect(() => {
    if (isSpellCinematicPending || !flipRevealRef.current) return;
    flipRevealRef.current = false;
    useUiStore.getState().setTrapReveal(null);
  }, [isSpellCinematicPending]);

  const latestSwordsEvent = lastEvents.find(
    (event): event is MagicEvent => event.type === 'magic' && event.cardId === SWORDS_OF_REVEALING_LIGHT_ID,
  ) ?? null;
  const pendingSwordsEvent = spellActivation?.cardId === SWORDS_OF_REVEALING_LIGHT_ID
    && spellActivation.magicEvent
    && spellActivation.magicEvent !== releasedMagicEvent
    ? spellActivation.magicEvent
    : latestSwordsEvent && latestSwordsEvent !== releasedMagicEvent
      ? latestSwordsEvent
      : null;

  const finishRaigekiStrike = (id: number) => {
    if (!raigekiStrike || raigekiStrike.id !== id) return;
    setRaigekiStrike(null);
    setReleasedMagicEvent(raigekiStrike.magicEvent);
  };

  if (!game) return null;
  const playerHasActiveSwords = game.players.player.spells.some(
    (spell) => spell?.cardId === SWORDS_OF_REVEALING_LIGHT_ID && !spell.faceDown,
  );
  const opponentHasActiveSwords = game.players.opponent.spells.some(
    (spell) => spell?.cardId === SWORDS_OF_REVEALING_LIGHT_ID && !spell.faceDown,
  );
  // A carta fica no campo do lançador, mas as espadas atingem o campo adversário.
  const playerMonsterOverlay = (
    <>
      {opponentHasActiveSwords && pendingSwordsEvent?.player !== 'opponent'
        ? <SwordsOfRevealingLightEffect targetOwner="player" />
        : null}
      {raigekiStrike?.magicEvent.player === 'opponent' ? (
        <RaigekiLightningEffect
          key={raigekiStrike.id}
          targetOwner="player"
          onComplete={() => finishRaigekiStrike(raigekiStrike.id)}
        />
      ) : null}
    </>
  );
  const opponentMonsterOverlay = (
    <>
      {playerHasActiveSwords && pendingSwordsEvent?.player !== 'player'
        ? <SwordsOfRevealingLightEffect targetOwner="opponent" />
        : null}
      {raigekiStrike?.magicEvent.player === 'player' ? (
        <RaigekiLightningEffect
          key={raigekiStrike.id}
          targetOwner="opponent"
          onComplete={() => finishRaigekiStrike(raigekiStrike.id)}
        />
      ) : null}
    </>
  );
  const myTurn = game.active === 'player' && !game.winner;

  const endTurn = (
    <button
      type="button"
      className={`btn-gold end-turn-button shrink-0 px-2 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs ${endTurnSpinning ? 'is-passing' : ''}`}
      disabled={!myTurn || invocationInProgress || fusionPreviewPhase !== 'idle'}
      onClick={() => dispatchPlayer({ type: 'endTurn' })}
      onAnimationIteration={(event) => {
        if (event.animationName === 'end-turn-spin' && !opponentTurnActive) setEndTurnSpinning(false);
      }}
      data-testid="end-turn"
      aria-label="Encerrar turno"
    >
      <ArrowLeftRight className="end-turn-icon" size={18} strokeWidth={2.25} aria-hidden="true" />
      <span className="end-turn-asset" aria-hidden="true" />
      <span className="end-turn-label">ENCERRAR TURNO</span>
    </button>
  );

  return (
    <div
      ref={arenaRootRef}
      className={`game-arena arena-vars bg-desert flex justify-center gap-2 p-2 sm:gap-3 sm:p-3 lg:gap-4 lg:p-3 ${tabletLayout ? 'arena-wide' : 'arena-mobile'} ${introActive ? 'is-entry-cinematic is-entry-hiding-ui' : ''} ${sceneRevealActive ? 'is-entry-scene-settle is-entry-hiding-ui' : ''} ${lpRevealActive ? 'is-entry-lp-reveal' : ''}`}
      data-testid="arena"
      onAnimationEnd={(event) => {
        if (!(event.target instanceof HTMLElement)) return;
        if (
          introActive
          && event.animationName === 'duel-field-materialize'
          && event.target.classList.contains('duel-board-surface')
        ) {
          if (introCompleteRef.current) return;
          introCompleteRef.current = true;
          onIntroComplete?.();
          return;
        }
        if (
          sceneRevealActive
          && event.animationName === 'duel-entry-scene-unveil'
          && event.target === event.currentTarget
        ) {
          if (sceneRevealCompleteRef.current) return;
          sceneRevealCompleteRef.current = true;
          onSceneRevealComplete?.();
          return;
        }
        if (
          !lpRevealActive
          || event.animationName !== 'duel-lp-reveal'
          || !event.target.classList.contains('duelist-bar')
          || lpRevealCompleteRef.current
        ) return;
        lpRevealCompleteRef.current = true;
        onLpRevealComplete?.();
      }}
    >
      <ArenaScenery opponentId={game.opponentId} />
      {tabletLayout ? (
        desktopLayout ? (
          <div className="arena-wide-layout arena-desktop-layout" data-testid="wide-game-layout">
            <aside className="arena-opponent-column" aria-label="Informações do oponente">
              <DuelistBar game={game} owner="opponent" directAttackBelow />
            </aside>
            <main
              className="arena-board duel-board-surface"
              aria-label="Campo de batalha e cartas"
              data-terrain={game.terrain ?? 'none'}
              data-terrain-activation={spellActivation?.terrain ? 'active' : undefined}
            >
              <FieldSide game={game} owner="opponent" monsterOverlay={opponentMonsterOverlay} />
              <CenterStrip game={game} />
              <FieldSide game={game} owner="player" monsterOverlay={playerMonsterOverlay} />
              <Hand game={game} />
            </main>
            <aside className="arena-sidebar" aria-label="Informações e controles do duelo">
              <section className="arena-card-info" aria-label="Detalhes da carta selecionada">
                <ActionPanel game={game} embedded />
              </section>
              <div className="arena-bottom-controls">
                <section className="arena-controls panel" aria-label="Controles da partida">
                  {endTurn}
                </section>
                <section className="arena-player-info" aria-label="Informações do jogador">
                  <DuelistBar game={game} owner="player" />
                </section>
              </div>
            </aside>
          </div>
        ) : (
          <div className="arena-wide-layout" data-testid="wide-game-layout">
            <main
              className="arena-board duel-board-surface"
              aria-label="Campo de batalha e cartas"
              data-terrain={game.terrain ?? 'none'}
              data-terrain-activation={spellActivation?.terrain ? 'active' : undefined}
            >
              <FieldSide game={game} owner="opponent" monsterOverlay={opponentMonsterOverlay} />
              <CenterStrip game={game} />
              <FieldSide game={game} owner="player" monsterOverlay={playerMonsterOverlay} />
              <Hand game={game} />
              <DuelistBar game={game} owner="player" />
            </main>
            <aside className="arena-sidebar" aria-label="Informações e controles do duelo">
              <section className="arena-health-stack" aria-label="Pontos de vida do oponente">
                <DuelistBar game={game} owner="opponent" />
              </section>
              <section className="arena-controls panel" aria-label="Controles da partida">
                {endTurn}
              </section>
              <ActionPanel game={game} embedded />
            </aside>
          </div>
        )
      ) : (
        <div className="mobile-game-layout" data-testid="mobile-game-layout">
          <DuelistBar game={game} owner="opponent" />
          <main
            className="mobile-field-stack duel-board-surface"
            aria-label="Campo de batalha"
            data-terrain={game.terrain ?? 'none'}
            data-terrain-activation={spellActivation?.terrain ? 'active' : undefined}
          >
            <div className="mobile-field-units">
              <div className="mobile-opponent-field">
                <FieldSide game={game} owner="opponent" monsterOverlay={opponentMonsterOverlay} />
              </div>
              <CenterStrip game={game} />
              <FieldSide game={game} owner="player" monsterOverlay={playerMonsterOverlay} />
            </div>
          </main>
          <section className="mobile-info-area" aria-label="Detalhes da carta selecionada">
            <ActionPanel game={game} embedded mobile />
          </section>
          <footer className="mobile-bottom-dock" aria-label="Sua mão e controles">
            <Hand game={game} />
            <DuelistBar game={game} owner="player">
              {endTurn}
            </DuelistBar>
          </footer>
        </div>
      )}
      {spellActivation ? (
        <MagicActivationCinematic
          key={spellActivation.id}
          activation={spellActivation}
          onComplete={(id) => {
            if (spellActivation.id !== id) return;
            setSpellActivation(null);
            if (spellActivation.magicEvent?.cardId === RAIGEKI_ID) {
              setRaigekiStrike({ id, magicEvent: spellActivation.magicEvent });
            } else if (spellActivation.magicEvent) {
              setReleasedMagicEvent(spellActivation.magicEvent);
            }
          }}
        />
      ) : null}
      {isTrapCinematicPending && currentTrapEvent ? (
        <TrapActivationCinematic
          key={trapSequenceId}
          event={currentTrapEvent}
          id={trapSequenceId}
          onComplete={(id) => { if (id === trapSequenceId) setReleasedTrapEvent(currentTrapEvent); }}
        />
      ) : null}
      {banner ? <TurnBannerAnchor banner={banner} /> : null}
      {toast ? (
        <div key={toast.id} className="fx-shake fixed left-1/2 top-3 z-[80] w-[min(92vw,420px)] -translate-x-1/2 rounded-lg border border-crimson bg-night/95 px-4 py-2 text-center text-sm text-red-200 shadow-xl" role="alert" data-testid="toast">
          {toast.text}
        </div>
      ) : null}
      {showResult ? (
        <ResultOverlay
          game={game}
          onRestart={onRestart}
          onMenu={onMenu}
          reward={reward}
          autoContinueAfterMs={resultAutoContinueAfterMs}
          onAutoContinue={onResultAutoContinue}
          online={online}
          rematchStatus={rematchStatus}
          rematchAccepted={rematchAccepted}
          rematchAcceptedCount={rematchAcceptedCount}
          onRematch={onRematch}
        />
      ) : null}
      {online && onlineStatus !== 'matched' ? <OnlineRecoveryPanel status={onlineStatus} message={onlineError} onReturn={onMenu} /> : null}
      {online && onlineStatus === 'matched' && onlinePeerStatus === 'disconnected' && !game?.winner ? <OnlinePeerBanner graceUntil={onlinePeerGraceUntil} onLeave={onMenu} /> : null}
      <CardPreviewOverlay game={game} />
    </div>
  );
}
