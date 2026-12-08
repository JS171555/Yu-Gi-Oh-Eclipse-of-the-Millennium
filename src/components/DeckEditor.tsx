import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { db } from '../data';
import { DECK_SIZE, MAX_COPIES } from '../engine/deckManager';
import { isSupported } from '../engine/cardEffects';
import { useCollectionStore, validateCollectionDeck } from '../store/collectionStore';
import { ArrowLeft, Minus, Plus, RefreshCw, X } from '../ui/icons';
import { KIND_PT } from '../ui/labels';
import type { Card } from '../types/card';
import { CardView } from './CardView';

type CollectionTab = 'drops' | 'all';
type SortMode = 'id' | 'name' | 'atk';

const DECK_EXIT_MS = 320;
const DECK_CARD_ADD_MS = 760;
const DECK_CARD_REMOVE_MS = 520;
const DECK_CLEAR_MS = 660;

function compareCards(a: Card, b: Card, mode: SortMode): number {
  if (mode === 'name') return a.name.localeCompare(b.name, 'pt-BR');
  if (mode === 'atk') return b.atk - a.atk || a.name.localeCompare(b.name, 'pt-BR');
  return a.id - b.id;
}

function sortCards(cards: Card[], mode: SortMode): Card[] {
  return [...cards].sort((a, b) => compareCards(a, b, mode));
}

function countById(ids: readonly number[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

export function canAddCardToDeck(ownedCopies: number, inDeck: number, deckSize: number, supported: boolean): boolean {
  return supported && deckSize < DECK_SIZE && inDeck < MAX_COPIES && inDeck < ownedCopies;
}

/**
 * Editor de deck do jogador. Cada alteração é persistida imediatamente no
 * rascunho somente quando ele tem 40 cartas válidas; nesse momento também
 * vira o deck do duelo. O jogador não pode sair com um deck incompleto.
 *
 * Layout: no mobile em retrato a coleção fica acima e o deck abaixo; no
 * desktop o deck fica à esquerda e a coleção à direita (ver index.css).
 */
export function DeckEditor({ onBack }: { onBack: () => void }) {
  const owned = useCollectionStore((s) => s.owned);
  const drops = useCollectionStore((s) => s.drops);
  const draftDeck = useCollectionStore((s) => s.draftDeck);
  const saveDraft = useCollectionStore((s) => s.saveDraft);
  const restoreStarterDeck = useCollectionStore((s) => s.restoreStarterDeck);
  const [draft, setDraft] = useState<number[]>(() => [...draftDeck]);
  const [tab, setTab] = useState<CollectionTab>('drops');
  const [collectionSort, setCollectionSort] = useState<SortMode>('id');
  const [deckSort, setDeckSort] = useState<SortMode>('id');
  const [notice, setNotice] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [addedCardId, setAddedCardId] = useState<number | null>(null);
  const [removingCardKey, setRemovingCardKey] = useState<string | null>(null);
  const leavingRef = useRef(false);
  const leaveTimer = useRef<number | null>(null);
  const addAnimationTimer = useRef<number | null>(null);
  const removeAnimationTimer = useRef<number | null>(null);
  const removalInProgressRef = useRef(false);

  useEffect(() => () => {
    if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
    if (addAnimationTimer.current !== null) window.clearTimeout(addAnimationTimer.current);
    if (removeAnimationTimer.current !== null) window.clearTimeout(removeAnimationTimer.current);
  }, []);

  const dropCounts = useMemo(() => countById(drops), [drops]);
  const deckCounts = useMemo(() => countById(draft), [draft]);
  const errors = useMemo(() => validateCollectionDeck(draft, owned), [draft, owned]);

  const ownedCards = useMemo(() => {
    const ids = Object.keys(owned)
      .map(Number)
      .filter((id) => (owned[id] ?? 0) > 0);
    const cards = ids.map((id) => db.getCard(id));
    const filtered = cards.filter((card) => tab !== 'drops' || (dropCounts.get(card.id) ?? 0) > 0);
    return sortCards(filtered, collectionSort);
  }, [owned, tab, collectionSort, dropCounts]);

  const sortedDraft = useMemo(
    () => draft
      .map((id, originalIndex) => ({ card: db.getCard(id), originalIndex }))
      .sort((a, b) => compareCards(a.card, b.card, deckSort)),
    [draft, deckSort],
  );
  const newestAddedTileIndex = addedCardId === null
    ? -1
    : sortedDraft.reduce((lastIndex, entry, index) => entry.card.id === addedCardId ? index : lastIndex, -1);

  const totalDrops = drops.length;

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2200);
  }

  /** Atualiza a tela; o rascunho só é persistido quando fica válido. */
  function updateDraft(next: number[]) {
    setDraft(next);
    saveDraft(next);
  }

  function cancelAddAnimation() {
    if (addAnimationTimer.current !== null) window.clearTimeout(addAnimationTimer.current);
    addAnimationTimer.current = null;
    setAddedCardId(null);
  }

  function addCard(card: Card) {
    if (removalInProgressRef.current) return;
    const ownedCopies = owned[card.id] ?? 0;
    const inDeck = deckCounts.get(card.id) ?? 0;
    if (draft.length >= DECK_SIZE) {
      showNotice('O deck já tem 40 cartas. Remova uma antes de adicionar.');
      return;
    }
    if (inDeck >= MAX_COPIES) {
      showNotice(`Limite de ${MAX_COPIES} cópias de ${card.name}.`);
      return;
    }
    if (inDeck >= ownedCopies) {
      showNotice(`Você possui ${ownedCopies} cópia(s) de ${card.name}.`);
      return;
    }
    if (!isSupported(card)) {
      showNotice(`${card.name} ainda não tem efeito implementado nesta demo.`);
      return;
    }
    setAddedCardId(card.id);
    if (addAnimationTimer.current !== null) window.clearTimeout(addAnimationTimer.current);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    addAnimationTimer.current = window.setTimeout(() => {
      setAddedCardId((current) => current === card.id ? null : current);
      addAnimationTimer.current = null;
    }, reducedMotion ? 0 : DECK_CARD_ADD_MS);
    updateDraft([...draft, card.id]);
  }

  function removeAt(index: number, tileKey: string) {
    if (removalInProgressRef.current || index < 0) return;
    cancelAddAnimation();
    removalInProgressRef.current = true;
    setRemovingCardKey(tileKey);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    removeAnimationTimer.current = window.setTimeout(() => {
      updateDraft(draft.filter((_, i) => i !== index));
      setRemovingCardKey(null);
      removalInProgressRef.current = false;
      removeAnimationTimer.current = null;
    }, reducedMotion ? 0 : DECK_CARD_REMOVE_MS);
  }

  function clearDeck() {
    if (removalInProgressRef.current || draft.length === 0) return;
    cancelAddAnimation();
    removalInProgressRef.current = true;
    setRemovingCardKey('all');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    removeAnimationTimer.current = window.setTimeout(() => {
      updateDraft([]);
      setRemovingCardKey(null);
      removalInProgressRef.current = false;
      removeAnimationTimer.current = null;
    }, reducedMotion ? 0 : DECK_CLEAR_MS);
  }

  function handleBack() {
    if (leavingRef.current || removalInProgressRef.current) return;
    const saveErrors = saveDraft(draft);
    if (saveErrors.length > 0) {
      const missing = DECK_SIZE - draft.length;
      const message = missing > 0
        ? `Complete o deck com ${DECK_SIZE} cartas para sair. ${missing === 1 ? 'Falta 1 carta.' : `Faltam ${missing} cartas.`}`
        : saveErrors[0];
      showNotice(message);
      return;
    }
    leavingRef.current = true;
    setLeaving(true);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    leaveTimer.current = window.setTimeout(onBack, reducedMotion ? 0 : DECK_EXIT_MS);
  }

  function handleRestoreStarter() {
    if (removalInProgressRef.current) return;
    cancelAddAnimation();
    restoreStarterDeck();
    setDraft([...db.starterDeck.cards]);
    setDeckSort('id');
    showNotice('Deck inicial restaurado.');
  }

  function deckTileExitStyle(index: number): CSSProperties | undefined {
    return removingCardKey === 'all'
      ? { '--deck-exit-delay': `${Math.min(index * 7, 120)}ms` } as CSSProperties
      : undefined;
  }

  return (
    <main
      className={`deck-editor${leaving ? ' is-leaving' : ''}`}
      data-testid="deck-editor"
      aria-label="Editar Deck"
      aria-busy={leaving}
    >
      <div className="deck-editor__landscape" aria-hidden="true" />
      <div className="deck-editor__vignette" aria-hidden="true" />

      <header className="deck-editor__header">
        <button
          type="button"
          className="deck-editor__back btn-ghost"
          onClick={handleBack}
          disabled={removingCardKey !== null}
          aria-label="Voltar ao menu principal"
          data-testid="deck-back"
        >
          <ArrowLeft size={18} aria-hidden />
          <span>MENU</span>
        </button>
        <div className="deck-editor__heading">
          <h1>DECK</h1>
        </div>
        <span className="deck-editor__header-spacer" aria-hidden="true" />
      </header>

      <div className="deck-editor__body">
        <section className="deck-panel deck-panel--collection" aria-label="Cartas dropadas e coleção" data-testid="deck-collection">
          <header className="deck-panel__header">
            <h2>{tab === 'drops' ? 'COLEÇÃO' : 'TODAS AS CARTAS'}</h2>
          </header>

          <div className="deck-panel__toolbar">
            <div className="deck-tabs" role="tablist" aria-label="Filtrar coleção">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'drops'}
                className={`deck-tab${tab === 'drops' ? ' is-active' : ''}`}
                onClick={() => setTab('drops')}
                data-testid="deck-tab-drops"
              >
                Drops <span>{totalDrops}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'all'}
                className={`deck-tab${tab === 'all' ? ' is-active' : ''}`}
                onClick={() => setTab('all')}
                data-testid="deck-tab-all"
              >
                Todas <span>{Object.keys(owned).length}</span>
              </button>
            </div>
            <label className="deck-sort">
              <select
                value={collectionSort}
                onChange={(event) => setCollectionSort(event.target.value as SortMode)}
                aria-label="Classificar coleção"
              >
                <option value="id">Nº</option>
                <option value="name">Nome</option>
                <option value="atk">ATK</option>
              </select>
            </label>
          </div>

          <div className="deck-panel__list deck-collection-list" role="list">
            {ownedCards.length === 0 ? (
              <div className="deck-empty" data-testid="deck-collection-empty">
                {tab === 'drops' ? (
                  <>
                    <strong>Nenhuma carta dropada ainda.</strong>
                    <span>Vença Simon Muran para conquistar cartas da tabela oficial.</span>
                  </>
                ) : (
                  <>
                    <strong>Nenhuma carta encontrada.</strong>
                    <span>Sua coleção ainda está vazia.</span>
                  </>
                )}
              </div>
            ) : ownedCards.map((card) => {
              const ownedCopies = owned[card.id] ?? 0;
              const inDeck = deckCounts.get(card.id) ?? 0;
              const dropped = dropCounts.get(card.id) ?? 0;
              const supported = isSupported(card);
              const canAdd = canAddCardToDeck(ownedCopies, inDeck, draft.length, supported);
              return (
                <button
                  type="button"
                  key={card.id}
                  className={`deck-collection-row${canAdd ? '' : ' is-disabled'}${addedCardId === card.id ? ' is-added' : ''}`}
                  onClick={() => addCard(card)}
                  disabled={!canAdd || removingCardKey !== null}
                  data-testid={`deck-card-${card.id}`}
                  aria-label={`Adicionar ${card.name}. Possui ${ownedCopies}; ${inDeck} no deck.`}
                  title={supported ? undefined : 'Efeito ainda não implementado nesta demo'}
                >
                  <span className="deck-collection-row__art">
                    <CardView cardId={card.id} />
                  </span>
                  <span className="deck-collection-row__copy">
                    <strong>{card.name}</strong>
                    <small>
                      {KIND_PT[card.kind]}
                      {card.kind === 'monster' ? ` · ${card.type} · ${card.atk}/${card.def}` : ''}
                    </small>
                    {!supported ? <em className="deck-collection-row__unsupported">NÃO JOGÁVEL NA DEMO</em> : null}
                  </span>
                  <span className="deck-collection-row__counts">
                    {dropped > 0 ? <b className="deck-drop-badge">DROP ×{dropped}</b> : null}
                    <span>×{ownedCopies}</span>
                    {inDeck > 0 ? <small>{inDeck}/{MAX_COPIES} no deck</small> : null}
                  </span>
                  <span className="deck-collection-row__add" aria-hidden>
                    {inDeck > 0 ? <Minus size={14} /> : <Plus size={15} />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="deck-panel deck-panel--deck" aria-label="Seu deck" data-testid="deck-list">
          <header className="deck-panel__header">
            <h2>SEU DECK</h2>
            <span className={`deck-panel__badge${draft.length === DECK_SIZE ? ' is-complete' : ''}`} data-testid="deck-count">
              {draft.length}<small> / {DECK_SIZE}</small>
            </span>
          </header>

          <div className="deck-panel__toolbar">
            <label className="deck-sort">
              <select
                value={deckSort}
                onChange={(event) => setDeckSort(event.target.value as SortMode)}
                disabled={removingCardKey !== null}
                aria-label="Classificar deck"
                data-testid="deck-sort"
              >
                <option value="id">Nº da carta</option>
                <option value="name">Nome</option>
                <option value="atk">ATK</option>
              </select>
            </label>
            <div className="deck-deck-actions">
              <button
                type="button"
                className="btn-ghost deck-small-button"
                onClick={handleRestoreStarter}
                disabled={removingCardKey !== null}
                data-testid="deck-restore-starter"
              >
                <RefreshCw size={14} aria-hidden /> RESTAURAR
              </button>
              <button
                type="button"
                className="btn-ghost deck-small-button"
                onClick={clearDeck}
                disabled={draft.length === 0 || removingCardKey !== null}
                data-testid="deck-clear"
              >
                LIMPAR
              </button>
            </div>
          </div>

          <div className="deck-validation" aria-live="polite">
            {errors.length === 0 ? (
              <span className="is-ok">Deck válido</span>
            ) : (
              <span className="is-error">{errors.slice(0, 2).join(' · ')}</span>
            )}
          </div>

          <div className="deck-panel__list deck-grid" role="list">
            {sortedDraft.length === 0 ? (
              <div className="deck-empty">
                <strong>Seu deck está vazio.</strong>
                <span>Toque em uma carta da coleção para adicioná-la.</span>
              </div>
            ) : sortedDraft.map(({ card, originalIndex }, index) => {
              const tileKey = `${card.id}-${index}`;
              const isRemoving = removingCardKey === 'all' || removingCardKey === tileKey;
              const isAdding = newestAddedTileIndex === index;
              return (
                <button
                  type="button"
                  key={tileKey}
                  className={`deck-tile${isAdding ? ' is-adding' : ''}${isRemoving ? ' is-removing' : ''}`}
                  onClick={() => removeAt(originalIndex, tileKey)}
                  disabled={removingCardKey !== null}
                  style={deckTileExitStyle(index)}
                  aria-label={`Remover ${card.name} do deck`}
                  data-testid={`deck-remove-${card.id}`}
                  title={`Remover ${card.name}`}
                >
                  <CardView cardId={card.id} />
                  <span className="deck-tile__remove" aria-hidden><X size={12} /></span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {notice ? (
        <div key={notice} className="deck-editor__notice" role="status" aria-live="polite">
          {notice}
        </div>
      ) : null}
    </main>
  );
}
