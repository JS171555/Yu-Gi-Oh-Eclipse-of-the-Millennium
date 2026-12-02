import { db } from '../data';
import { effectiveStats } from '../engine/fieldEngine';
import { previewChain } from '../engine/gameEngine';
import { playBlockReason } from '../engine/queries';
import type { GameState } from '../types/game';
import { dispatchPlayer } from '../ui/actions';
import { ArrowUp, RefreshCw } from '../ui/icons';
import { useUiStore } from '../ui/uiStore';
import { PlacementPicker, buildPlacement } from './PlacementPicker';

const name = (id: number) => db.getCard(id).name;

/** Prévia compacta da jogada; as escolhas continuam ligadas aos mesmos handlers do motor. */
export function PlayBuilder({ game }: { game: GameState }) {
  const selection = useUiStore((s) => s.selection);
  const fieldTarget = useUiStore((s) => s.fieldTarget);
  const posChoice = useUiStore((s) => s.posChoice);
  const starIndex = useUiStore((s) => s.starIndex);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const toggleFieldTarget = useUiStore((s) => s.toggleFieldTarget);

  const hand = game.players.player.hand;
  const sel = selection.filter((i) => i < hand.length);
  const cards = sel.map((i) => db.getCard(hand[i] as number));
  const first = cards[0];
  if (!first) return null;
  const block = playBlockReason(game, 'player');

  const chips = (
    <div className="play-selection-summary" data-testid="chain-chips">
      <span>{sel.length} {sel.length === 1 ? 'carta' : 'cartas'} selecionada{sel.length === 1 ? '' : 's'}</span>
      {fieldTarget !== null && game.players.player.monsters[fieldTarget] ? (
        <button type="button" onClick={() => toggleFieldTarget(fieldTarget)} className="btn-ghost play-target-chip" title="Remover monstro do campo da jogada">
          Campo: {name((game.players.player.monsters[fieldTarget] as { cardId: number }).cardId)} ×
        </button>
      ) : null}
      <button type="button" onClick={clearSelection} className="play-clear-selection">Limpar</button>
    </div>
  );

  const blocked = block ? <p className="play-blocked" role="alert">{block}</p> : null;

  // Magia ou ritual (carta única, sem monstro do campo)
  if (cards.length === 1 && fieldTarget === null && (first.kind === 'magic' || first.kind === 'ritual')) {
    const ritual = first.kind === 'ritual' ? db.getRitual(first.id) : null;
    const resultCard = ritual ? db.getCard(ritual.result) : null;
    const placement = resultCard ? buildPlacement(resultCard, posChoice, starIndex) : undefined;
    return (
      <div className="play-builder" data-testid="play-builder">
        {chips}
        {ritual && resultCard ? (
          <div className="play-ritual-info">
            <p>Ritual → <b>{resultCard.name}</b> <span>({resultCard.atk}/{resultCard.def})</span></p>
            <p className="play-ritual-materials">
              {ritual.materials.map((m) => {
                const ok = game.players.player.monsters.some((x) => x && !x.faceDown && x.cardId === m);
                return (
                  <span key={m} className={ok ? 'text-emerald-300' : 'text-red-300'}>
                    {ok ? '✓' : '×'} {name(m)}
                  </span>
                );
              })}
            </p>
            <PlacementPicker card={resultCard} />
          </div>
        ) : null}
        {blocked}
        <div className="play-actions">
          <button
            type="button"
            className="btn-gold flex-1 py-2 text-sm"
            onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, placement })}
          >
            {ritual ? 'Realizar ritual' : 'Ativar'}
          </button>
          <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, faceDown: true })}>
            Baixar
          </button>
        </div>
      </div>
    );
  }

  // Equipamento sozinho precisa de alvo
  if (cards.length === 1 && fieldTarget === null && first.kind === 'equip') {
    return (
      <div className="play-builder" data-testid="play-builder">
        {chips}
        <p className="play-hint" role="status">Toque em um monstro seu para equipar {first.name}.</p>
        {blocked}
      </div>
    );
  }

  // Cadeia de fusão / invocação / equipamento
  const preview = previewChain(game, 'player', sel, fieldTarget ?? undefined);
  const result = preview.valid && preview.resultCardId !== undefined ? db.getCard(preview.resultCardId) : null;
  const resultStats = preview.valid && preview.chain?.monster ? effectiveStats(preview.chain.monster, game.terrain) : null;
  const fused = preview.chain?.steps.some((s) => s.kind === 'fusion') ?? false;
  const equipTargetAttempt = cards.length === 1 && first.kind === 'equip' && fieldTarget !== null;
  const verb = equipTargetAttempt
    ? 'Equipar'
    : preview.fallbackPlay
      ? 'Jogar última carta'
      : preview.inPlace
        ? 'Equipar'
        : fused
          ? 'Fundir e invocar'
          : 'Invocar';
  const placement = result && !preview.inPlace ? buildPlacement(result, posChoice, starIndex) : undefined;
  const resultIsSelectedCard = Boolean(
    cards.length === 1 && fieldTarget === null && !fused && result?.id === first.id,
  );
  const resultRepeatsSelection = Boolean(
    resultIsSelectedCard && resultStats?.atk === first.atk && resultStats?.def === first.def,
  );

  return (
    <div className="play-builder" data-testid="play-builder">
      {chips}
      {preview.fallbackPlay ? (
        <p className="play-discard-warning" role="status">Combinação incompatível. Ao confirmar, as cartas anteriores serão descartadas e a última seleção será jogada normalmente.</p>
      ) : result && resultStats ? (
        resultRepeatsSelection ? null : (
          <div className="play-result" data-testid="fusion-result">
            <span aria-hidden="true">→</span>
            <p>
              {resultIsSelectedCard
                ? <>No terreno: ATK {resultStats.atk} / DEF {resultStats.def}</>
                : <><b>{result.name}</b> · ATK {resultStats.atk} / DEF {resultStats.def}</>}
            </p>
          </div>
        )
      ) : (
        <p className="play-blocked" role="alert">{preview.reason}</p>
      )}
      {result && !preview.inPlace ? <PlacementPicker card={result} /> : null}
      {blocked}
      <button
        type="button"
        disabled={Boolean(block) || (!preview.valid && !equipTargetAttempt)}
        aria-label={verb === 'Invocar' || verb === 'Fundir e invocar' ? verb : undefined}
        title={verb === 'Invocar' || verb === 'Fundir e invocar' ? verb : undefined}
        className={`${preview.fallbackPlay ? 'btn-discard' : 'btn-gold'} w-full py-2 text-sm`}
        onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, fieldSlot: fieldTarget ?? undefined, placement })}
      >
        {verb === 'Invocar' ? (
          <span className="flex justify-center"><ArrowUp aria-hidden="true" className="h-5 w-5" /></span>
        ) : verb === 'Fundir e invocar' ? (
          <span className="flex justify-center"><RefreshCw aria-hidden="true" className="h-5 w-5" /></span>
        ) : verb}
      </button>
    </div>
  );
}
