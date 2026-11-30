import { db } from '../data';
import { effectiveStats } from '../engine/fieldEngine';
import { previewChain } from '../engine/gameEngine';
import { playBlockReason } from '../engine/queries';
import type { GameState } from '../types/game';
import { dispatchPlayer } from '../ui/actions';
import { useUiStore } from '../ui/uiStore';
import { CardView } from './CardView';
import { PlacementPicker, buildPlacement } from './PlacementPicker';

const name = (id: number) => db.getCard(id).name;

/** Monta a jogada do turno: carta única, magia, ritual ou cadeia de fusão/equipamento com pré-visualização. */
export function PlayBuilder({ game }: { game: GameState }) {
  const selection = useUiStore((s) => s.selection);
  const fieldTarget = useUiStore((s) => s.fieldTarget);
  const posChoice = useUiStore((s) => s.posChoice);
  const starIndex = useUiStore((s) => s.starIndex);
  const toggleHand = useUiStore((s) => s.toggleHand);
  const clearSelection = useUiStore((s) => s.clearSelection);
  const toggleFieldTarget = useUiStore((s) => s.toggleFieldTarget);
  const dismissPanel = useUiStore((s) => s.dismissPanel);

  const hand = game.players.player.hand;
  const sel = selection.filter((i) => i < hand.length);
  const cards = sel.map((i) => db.getCard(hand[i] as number));
  const first = cards[0];
  if (!first) return null;
  const block = playBlockReason(game, 'player');

  const chips = (
    <div className="flex flex-wrap items-center gap-1" data-testid="chain-chips">
      {fieldTarget !== null && game.players.player.monsters[fieldTarget] ? (
        <button type="button" onClick={() => toggleFieldTarget(fieldTarget)} className="btn-ghost px-2 py-0.5 text-xs" title="Remover monstro do campo da jogada">
          Campo: {name((game.players.player.monsters[fieldTarget] as { cardId: number }).cardId)} ✕
        </button>
      ) : null}
      {sel.map((idx, n) => (
        <button key={idx} type="button" onClick={() => toggleHand(idx)} className="btn-ghost px-2 py-0.5 text-xs">
          {n + 1}. {name(hand[idx] as number)} ✕
        </button>
      ))}
      <button type="button" onClick={clearSelection} className="px-1 text-xs text-sand/60 underline">
        limpar
      </button>
    </div>
  );

  const blocked = block ? <p className="text-xs text-red-300" role="alert">{block}</p> : null;

  // Magia ou ritual (carta única, sem monstro do campo)
  if (cards.length === 1 && fieldTarget === null && (first.kind === 'magic' || first.kind === 'ritual')) {
    const ritual = first.kind === 'ritual' ? db.getRitual(first.id) : null;
    const resultCard = ritual ? db.getCard(ritual.result) : null;
    const placement = resultCard ? buildPlacement(resultCard, posChoice, starIndex) : undefined;
    return (
      <div className="space-y-2">
        {chips}
        {ritual && resultCard ? (
          <div className="text-xs">
            <p>
              Resultado: <b className="text-gold">{resultCard.name}</b> ({resultCard.atk}/{resultCard.def})
            </p>
            <p className="text-sand/80">
              Exige em campo (viradas para cima):{' '}
              {ritual.materials.map((m) => {
                const ok = game.players.player.monsters.some((x) => x && !x.faceDown && x.cardId === m);
                return (
                  <span key={m} className={`mr-1 ${ok ? 'text-emerald-300' : 'text-red-300'}`}>
                    {ok ? '✔' : '✖'} {name(m)}
                  </span>
                );
              })}
            </p>
            <PlacementPicker card={resultCard} />
          </div>
        ) : null}
        {blocked}
        <div className="flex gap-2">
          <button
            type="button"
            className="btn-gold flex-1 py-2 text-sm"
            onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, placement })}
          >
            {ritual ? 'Realizar ritual' : 'Ativar'}
          </button>
          <button type="button" className="btn-ghost px-3 py-2 text-sm" onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, faceDown: true })}>
            Baixar virada
          </button>
        </div>
      </div>
    );
  }

  // Equipamento sozinho precisa de alvo
  if (cards.length === 1 && fieldTarget === null && first.kind === 'equip') {
    return (
      <div className="space-y-2">
        {chips}
        <p className="text-xs text-sand/80" role="status">
          Toque em um dos seus monstros no campo para equipar {first.name}.
        </p>
        {game.players.player.monsters.some(Boolean) ? (
          <button type="button" className="btn-ghost w-full py-2 text-sm" onClick={dismissPanel}>
            Escolher monstro no campo
          </button>
        ) : null}
        {blocked}
      </div>
    );
  }

  // Cadeia de fusão / invocação / equipamento
  const preview = previewChain(game, 'player', sel, fieldTarget ?? undefined);
  const result = preview.valid && preview.resultCardId !== undefined ? db.getCard(preview.resultCardId) : null;
  const resultStats = preview.valid && preview.chain?.monster ? effectiveStats(preview.chain.monster, game.terrain) : null;
  const fused = preview.chain?.steps.some((s) => s.kind === 'fusion') ?? false;
  const verb = preview.inPlace ? 'Equipar' : fused ? 'Fundir e invocar' : 'Invocar';
  const placement = result && !preview.inPlace ? buildPlacement(result, posChoice, starIndex) : undefined;

  return (
    <div className="space-y-2" data-testid="play-builder">
      {chips}
      {fieldTarget === null && game.players.player.monsters.some(Boolean) && cards.some((card) => card.kind === 'monster' || card.kind === 'equip') ? (
        <button type="button" className="btn-ghost w-full py-2 text-xs sm:text-sm" onClick={dismissPanel}>
          Adicionar monstro do campo à jogada
        </button>
      ) : null}
      {preview.chain && preview.chain.steps.length > 0 ? (
        <ol className="space-y-0.5 text-xs" data-testid="fusion-steps">
          {preview.chain.steps.map((s, i) => (
            <li key={i}>
              {name(s.inputs[0])} + {name(s.inputs[1])} →{' '}
              <b className={s.kind === 'fusion' ? 'text-gold' : s.kind === 'equip' ? 'text-sky-300' : 'text-sand/70'}>{name(s.output)}</b>
              <span className="ml-1 text-sand/60">
                {s.kind === 'fusion' ? '(fusão)' : s.kind === 'equip' ? '(equipado)' : '(sem fusão)'}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      {result && resultStats ? (
        <div className="flex items-center gap-2 rounded bg-black/30 p-1.5" data-testid="fusion-result">
          <div className="w-12 shrink-0">
            <CardView cardId={result.id} stats={resultStats} />
          </div>
          <p className="text-xs">
            Resultado: <b className="text-gold">{result.name}</b>
            <br />
            ATK {resultStats.atk} / DEF {resultStats.def}
          </p>
        </div>
      ) : (
        <p className="text-xs text-red-300" role="alert">{preview.reason}</p>
      )}
      {result && !preview.inPlace ? <PlacementPicker card={result} /> : null}
      {blocked}
      <button
        type="button"
        disabled={!preview.valid}
        className="btn-gold w-full py-2 text-sm"
        onClick={() => dispatchPlayer({ type: 'play', handIndices: sel, fieldSlot: fieldTarget ?? undefined, placement })}
      >
        {verb}
      </button>
    </div>
  );
}
