import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { dispatchPlayer, startNewDuel } from '../ui/actions';
import { useDelayedResult, useEventFx, useMediaQuery, useOpponentTurn } from '../ui/hooks';
import { useUiStore } from '../ui/uiStore';
import { ArrowLeftRight } from '../ui/icons';
import { ActionPanel } from './ActionPanel';
import { CardView } from './CardView';
import { CenterStrip } from './CenterStrip';
import { DuelistBar } from './DuelistBar';
import { FieldSide } from './FieldSide';
import { Hand } from './Hand';
import { ResultOverlay } from './ResultOverlay';
import { SwordsOfRevealingLightEffect } from './SwordsOfRevealingLightEffect';
import { SpellEntryOverlay } from './SpellEntryOverlay';
import { waitForSpellEntry } from '../ui/spellFx';
import type { Terrain } from '../types/field';

const SWORDS_OF_REVEALING_LIGHT_ID = 348;

interface TerrainActivation {
  id: number;
  terrain: Terrain;
  cardId: number | null;
}

function TerrainCinematic({
  activation,
  onComplete,
}: {
  activation: TerrainActivation;
  onComplete: (id: number) => void;
}) {
  return (
    <div
      className="terrain-transition"
      data-terrain-effect={activation.terrain}
      data-testid="terrain-transition"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && event.animationName === 'terrain-overlay-life') {
          onComplete(activation.id);
        }
      }}
    >
      <div className="terrain-energy-particles">
        {Array.from({ length: 10 }, (_, index) => <i className="terrain-energy-particle" key={index} />)}
      </div>
      {activation.cardId !== null ? (
        <div className="terrain-spell-card">
          <CardView cardId={activation.cardId} className="terrain-spell-card-view" />
        </div>
      ) : null}
    </div>
  );
}

/** Mantém campo, mão e controles visíveis em todas as larguras de tela. */
export function Arena() {
  const game = useGameStore((s) => s.game);
  const lastEvents = useGameStore((s) => s.lastEvents);
  const toast = useUiStore((s) => s.toast);
  const banner = useUiStore((s) => s.banner);
  const spellEntry = useUiStore((s) => s.spellEntry);
  const tabletLayout = useMediaQuery('(min-width: 768px)');
  const desktopLayout = useMediaQuery('(min-width: 1280px)');
  const showResult = useDelayedResult();
  const terrainActivationSequence = useRef(0);
  const [terrainActivation, setTerrainActivation] = useState<TerrainActivation | null>(null);
  const [displayedTerrain, setDisplayedTerrain] = useState<Terrain | null>(game?.terrain ?? null);
  useEventFx();
  useOpponentTurn();

  useEffect(() => {
    const terrainEvent = lastEvents.find((event) => event.type === 'terrain');
    if (!terrainEvent) {
      if (game) setDisplayedTerrain(game.terrain);
      return;
    }

    const terrainEventIndex = lastEvents.indexOf(terrainEvent);
    const magicEvent = lastEvents
      .slice(0, terrainEventIndex)
      .reverse()
      .find((event) => event.type === 'magic');
    let cancelled = false;
    void (async () => {
      if (magicEvent?.type === 'magic') await waitForSpellEntry(magicEvent.player, magicEvent.cardId);
      if (cancelled) return;
      setDisplayedTerrain(terrainEvent.terrain);
      terrainActivationSequence.current += 1;
      setTerrainActivation({
        id: terrainActivationSequence.current,
        terrain: terrainEvent.terrain,
        cardId: magicEvent?.type === 'magic' ? magicEvent.cardId : null,
      });
    })();
    return () => { cancelled = true; };
  }, [lastEvents, game?.terrain]);

  if (!game) return null;
  const swordsEntryInFlight = spellEntry?.cardId === SWORDS_OF_REVEALING_LIGHT_ID && spellEntry.phase === 'flying';
  const playerHasActiveSwords = game.players.player.spells.some(
    (spell) => spell?.cardId === SWORDS_OF_REVEALING_LIGHT_ID && !spell.faceDown,
  ) && !(swordsEntryInFlight && spellEntry?.player === 'player');
  const opponentHasActiveSwords = game.players.opponent.spells.some(
    (spell) => spell?.cardId === SWORDS_OF_REVEALING_LIGHT_ID && !spell.faceDown,
  ) && !(swordsEntryInFlight && spellEntry?.player === 'opponent');
  // A carta fica no campo do lançador, mas as espadas atingem o campo adversário.
  const playerMonsterOverlay = opponentHasActiveSwords
    ? <SwordsOfRevealingLightEffect targetOwner="player" />
    : null;
  const opponentMonsterOverlay = playerHasActiveSwords
    ? <SwordsOfRevealingLightEffect targetOwner="opponent" />
    : null;
  const myTurn = game.active === 'player' && !game.winner;
  const isTurnBanner = banner?.text === 'Seu turno' || banner?.text.startsWith('Turno de ') === true;

  const endTurn = (
    <button
      type="button"
      className="btn-gold end-turn-button shrink-0 px-2 py-1.5 text-[10px] sm:px-4 sm:py-2 sm:text-xs"
      disabled={!myTurn}
      onClick={() => dispatchPlayer({ type: 'endTurn' })}
      data-testid="end-turn"
      aria-label="Encerrar turno"
    >
      <span className="end-turn-label">ENCERRAR TURNO</span>
      <ArrowLeftRight className="end-turn-icon" size={18} strokeWidth={2.25} aria-hidden="true" />
    </button>
  );

  return (
    <div className={`game-arena arena-vars bg-desert flex justify-center gap-2 p-2 sm:gap-3 sm:p-3 lg:gap-4 lg:p-3 ${tabletLayout ? 'arena-wide' : 'arena-mobile'}`} data-testid="arena">
      {tabletLayout ? (
        desktopLayout ? (
          <div className="arena-wide-layout arena-desktop-layout" data-testid="wide-game-layout">
            <aside className="arena-opponent-column" aria-label="Informações do oponente">
              <DuelistBar game={game} owner="opponent" directAttackBelow />
            </aside>
            <main
              className="arena-board duel-board-surface"
              aria-label="Campo de batalha e cartas"
              data-terrain={displayedTerrain ?? 'none'}
            >
              <FieldSide game={game} owner="opponent" monsterOverlay={opponentMonsterOverlay} />
              <CenterStrip game={game} terrainOverride={displayedTerrain} />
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
              data-terrain={displayedTerrain ?? 'none'}
            >
              <FieldSide game={game} owner="opponent" monsterOverlay={opponentMonsterOverlay} />
              <CenterStrip game={game} terrainOverride={displayedTerrain} />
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
            data-terrain={displayedTerrain ?? 'none'}
          >
            <div className="mobile-field-units">
              <div className="mobile-opponent-field">
                <FieldSide game={game} owner="opponent" monsterOverlay={opponentMonsterOverlay} />
              </div>
              <CenterStrip game={game} terrainOverride={displayedTerrain} />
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
      {terrainActivation ? (
        <TerrainCinematic
          key={terrainActivation.id}
          activation={terrainActivation}
          onComplete={(id) => setTerrainActivation((current) => (current?.id === id ? null : current))}
        />
      ) : null}
      <SpellEntryOverlay />
      {banner && isTurnBanner ? (
        <div className="turn-banner-anchor">
          <div key={`banner-${banner.id}`} className="banner pointer-events-none mx-auto w-max rounded-lg border border-gold bg-night/95 px-6 py-2 text-center font-display text-lg font-bold text-gold shadow-lg" role="status">
            {banner.text}
          </div>
        </div>
      ) : null}
      {toast ? (
        <div key={toast.id} className="fx-shake fixed left-1/2 top-3 z-[80] w-[min(92vw,420px)] -translate-x-1/2 rounded-lg border border-crimson bg-night/95 px-4 py-2 text-center text-sm text-red-200 shadow-xl" role="alert" data-testid="toast">
          {toast.text}
        </div>
      ) : null}
      {showResult ? <ResultOverlay game={game} onRestart={startNewDuel} /> : null}
    </div>
  );
}
