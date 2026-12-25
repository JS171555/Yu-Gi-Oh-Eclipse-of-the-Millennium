import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { db } from '../data';
import { DECK_SIZE, MAX_COPIES } from '../engine/deckManager';
import { isSupported } from '../engine/cardEffects';
import { useCollectionStore, validateCollectionDeck } from '../store/collectionStore';
import { useNewCardsStore } from '../store/newCardsStore';
import { ArrowLeft, Minus, Plus, RefreshCw } from '../ui/icons';
import { KIND_PT } from '../ui/labels';
import type { Card } from '../types/card';
import { CardView } from './CardView';
import { DeckCardPreview } from './DeckCardPreview';
import { useDeckDrag } from './useDeckDrag';

type CollectionTab = 'drops' | 'all';
type SortMode = 'id' | 'name' | 'atk';
type PreviewState = { source: 'deck' | 'collection'; index: number };

const NOTICE_MS = 2200;
const ROUTE_EXIT_MS = 260;
const COLLECTION_HOLD_MS = 450;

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

/** Motivo pelo qual a carta não pode entrar no deck agora, ou null se pode. */
export function deckAddBlockReason(card: Pick<Card, 'name'>, ownedCopies: number, inDeck: number, deckSize: number, supported: boolean): string | null {
  if (deckSize >= DECK_SIZE) return 'O deck já tem 40 cartas. Remova uma antes de adicionar.';
  if (inDeck >= MAX_COPIES) return `Limite de ${MAX_COPIES} cópias de ${card.name}.`;
  if (inDeck >= ownedCopies) return `Você possui ${ownedCopies} cópia(s) de ${card.name}.`;
  if (!supported) return `${card.name} ainda não tem efeito implementado nesta demo.`;
  return null;
}

/**
 * Editor de deck do jogador. Cada alteração é persistida imediatamente no
 * rascunho somente quando ele tem 40 cartas válidas; nesse momento também
 * vira o deck do duelo. O jogador não pode sair com um deck incompleto.
 *
 * Layout: no mobile em retrato a coleção fica acima e o deck abaixo; no
 * desktop o deck fica à esquerda e a coleção à direita (ver index.css).
 */
export function DeckEditor({ onBack, backLabel = 'Voltar ao menu' }: { onBack: () => void; backLabel?: string }) {
  const owned = useCollectionStore((s) => s.owned);
  const drops = useCollectionStore((s) => s.drops);
  const draftDeck = useCollectionStore((s) => s.draftDeck);
  const saveDraft = useCollectionStore((s) => s.saveDraft);
  const saveDraftChanges = useCollectionStore((s) => s.saveDraftChanges);
  const restoreStarterDeck = useCollectionStore((s) => s.restoreStarterDeck);
  const fresh = useNewCardsStore((s) => s.fresh);
  const acknowledgeNew = useNewCardsStore((s) => s.acknowledge);
  // Ordem fixada ao abrir o editor: as cartas novas ficam no começo mesmo depois de o selo sumir (sem a lista "pular").
  const [pinnedNew] = useState<number[]>(() => [...useNewCardsStore.getState().fresh]);
  const [draft, setDraft] = useState<number[]>(() => [...draftDeck]);
  const [tab, setTab] = useState<CollectionTab>('drops');
  const [collectionSort, setCollectionSort] = useState<SortMode>('id');
  const [deckSort, setDeckSort] = useState<SortMode>('id');
  const [notice, setNotice] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [preview, setPreview] = useState<PreviewState | null>(null);
  const collectionPanelRef = useRef<HTMLElement>(null);
  const holdTimer = useRef<number | null>(null);
  const holdFired = useRef(false);
  const leavingRef = useRef(false);
  const noticeTimer = useRef<number | null>(null);
  const leaveTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
  }, []);

  const dropCounts = useMemo(() => countById(drops), [drops]);
  const deckCounts = useMemo(() => countById(draft), [draft]);
  const errors = useMemo(() => validateCollectionDeck(draft, owned), [draft, owned]);

  const ownedCards = useMemo(() => {
    const ids = Object.keys(owned)
      .map(Number)
      .filter((id) => (owned[id] ?? 0) > 0);
    const cards = ids.map((id) => db.getCard(id));
    const isNew = (id: number) => pinnedNew.includes(id) || fresh.includes(id);
    const filtered = cards.filter((card) => tab !== 'drops' || (dropCounts.get(card.id) ?? 0) > 0 || isNew(card.id));
    const rank = (id: number) => {
      const order = [...fresh, ...pinnedNew.filter((n) => !fresh.includes(n))];
      const index = order.indexOf(id);
      return index < 0 ? Number.POSITIVE_INFINITY : index;
    };
    // Novas primeiro (mais recentes antes), depois a ordenação escolhida.
    return sortCards(filtered, collectionSort).sort((a, b) => {
      const ra = rank(a.id);
      const rb = rank(b.id);
      return ra === rb ? 0 : ra < rb ? -1 : 1;
    });
  }, [owned, tab, collectionSort, dropCounts, fresh, pinnedNew]);

  const sortedDraft = useMemo(() => {
    const seen = new Map<number, number>();
    return draft
      .map((id, originalIndex) => ({ card: db.getCard(id), originalIndex }))
      .sort((a, b) => compareCards(a.card, b.card, deckSort))
      .map((entry) => {
        const copy = seen.get(entry.card.id) ?? 0;
        seen.set(entry.card.id, copy + 1);
        return { ...entry, tileKey: `${entry.card.id}-${copy}` };
      });
  }, [draft, deckSort]);
  const totalDrops = drops.length;

  function showNotice(message: string) {
    setNotice(message);
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    noticeTimer.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimer.current = null;
    }, NOTICE_MS);
  }

  /** Atualiza a tela e persiste imediatamente, mesmo enquanto o deck está incompleto. */
  function updateDraft(next: number[]) {
    setDraft(next);
    saveDraftChanges(next);
  }

  function addCard(card: Card) {
    const reason = deckAddBlockReason(card, owned[card.id] ?? 0, deckCounts.get(card.id) ?? 0, draft.length, isSupported(card));
    if (reason) {
      showNotice(reason);
      return;
    }
    updateDraft([...draft, card.id]);
  }

  function removeAt(index: number) {
    if (index < 0) return;
    updateDraft(draft.filter((_, i) => i !== index));
  }

  const { ghost, draggingKey, begin: beginDrag, consumeClick } = useDeckDrag({
    getDropRect: () => collectionPanelRef.current?.getBoundingClientRect() ?? null,
    onDrop: (item) => {
      const entry = sortedDraft.find((e) => e.tileKey === item.key);
      if (!entry) return;
      removeAt(entry.originalIndex);
      showNotice(`${entry.card.name} removida do deck.`);
    },
  });

  function openDeckPreview(index: number) {
    if (consumeClick()) return;
    setPreview({ source: 'deck', index });
  }

  function openCollectionPreview(card: Card) {
    const index = ownedCards.findIndex((c) => c.id === card.id);
    if (index < 0) return;
    acknowledgeNew(card.id);
    setPreview({ source: 'collection', index });
  }

  /** Segurar uma carta da coleção abre a prévia (um toque simples continua adicionando). */
  function startHold(card: Card) {
    holdFired.current = false;
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    holdTimer.current = window.setTimeout(() => {
      holdTimer.current = null;
      holdFired.current = true;
      openCollectionPreview(card);
    }, COLLECTION_HOLD_MS);
  }

  function cancelHold() {
    if (holdTimer.current !== null) window.clearTimeout(holdTimer.current);
    holdTimer.current = null;
  }

  const previewLength = preview ? (preview.source === 'deck' ? sortedDraft.length : ownedCards.length) : 0;
  const previewEntry = preview
    ? preview.source === 'deck'
      ? sortedDraft[preview.index] ? { card: sortedDraft[preview.index].card, originalIndex: sortedDraft[preview.index].originalIndex } : null
      : ownedCards[preview.index] ? { card: ownedCards[preview.index], originalIndex: -1 } : null
    : null;

  function stepPreview(delta: number) {
    setPreview((current) => (current && previewLength > 0 ? { ...current, index: (current.index + delta + previewLength) % previewLength } : current));
  }

  function removeFromPreview() {
    if (!preview || !previewEntry) return;
    removeAt(previewEntry.originalIndex);
    const remaining = sortedDraft.length - 1;
    setPreview(remaining <= 0 ? null : { source: 'deck', index: Math.min(preview.index, remaining - 1) });
  }

  function clearDeck() {
    if (draft.length === 0) return;
    updateDraft([]);
  }

  function handleBack() {
    if (leavingRef.current) return;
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
    leaveTimer.current = window.setTimeout(onBack, reducedMotion ? 0 : ROUTE_EXIT_MS);
  }

  function handleRestoreStarter() {
    restoreStarterDeck();
    setDraft([...db.starterDeck.cards]);
    setDeckSort('id');
    showNotice('Deck inicial restaurado.');
  }

  return (
    <main
      className={`dk-screen profile-screen${leaving ? ' is-leaving' : ''}`}
      data-testid="deck-editor"
      aria-label="Editar Deck"
    >
      <div className="profile-screen__backdrop" aria-hidden="true" />
      <div className="profile-shell dk-shell">
      <header className="screen-header profile-header">
        <button
          type="button"
          className="btn-ghost btn-menu-return screen-return dk-back"
          onClick={handleBack}
          disabled={leaving}
          aria-label={backLabel}
          data-testid="deck-back"
        >
          <ArrowLeft size={18} aria-hidden />
          <span>{backLabel}</span>
        </button>
        <h1 className="screen-title profile-heading">DECK</h1>
      </header>

      <div className="dk-body">
        <section
          ref={collectionPanelRef}
          className={`dk-panel dk-panel--collection${draggingKey !== null ? ' is-drop-ready' : ''}${ghost?.over ? ' is-drop-over' : ''}`}
          aria-label="Cartas dropadas e coleção"
          data-testid="deck-collection"
        >
          <header className="dk-head">
            <h2>{tab === 'drops' ? 'COLEÇÃO' : 'TODAS AS CARTAS'}</h2>
          </header>

          <div className="dk-toolbar">
            <div className="dk-tabs" role="tablist" aria-label="Filtrar coleção">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'drops'}
                className={`dk-tab${tab === 'drops' ? ' is-active' : ''}`}
                onClick={() => setTab('drops')}
                data-testid="deck-tab-drops"
              >
                Drops <span>{totalDrops}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'all'}
                className={`dk-tab${tab === 'all' ? ' is-active' : ''}`}
                onClick={() => setTab('all')}
                data-testid="deck-tab-all"
              >
                Todas <span>{Object.keys(owned).length}</span>
              </button>
            </div>
            <label className="dk-sort">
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

          <div className="dk-list dk-collection" role="list">
            {ownedCards.length === 0 ? (
              <div className="dk-empty" data-testid="deck-collection-empty">
                {tab === 'drops' ? (
                  <>
                    <strong>Nenhuma carta dropada ainda.</strong>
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
              const isFresh = fresh.includes(card.id);
              return (
                <button
                  type="button"
                  key={card.id}
                  className={`dk-row${canAdd ? '' : ' is-disabled'}${isFresh ? ' is-new' : ''}`}
                  onClick={() => {
                    if (holdFired.current) { holdFired.current = false; return; }
                    acknowledgeNew(card.id);
                    if (canAdd) addCard(card);
                  }}
                  onPointerDown={() => startHold(card)}
                  onPointerUp={cancelHold}
                  onPointerLeave={cancelHold}
                  onPointerCancel={cancelHold}
                  onContextMenu={(event) => { event.preventDefault(); cancelHold(); holdFired.current = false; openCollectionPreview(card); }}
                  aria-disabled={!canAdd || undefined}
                  data-testid={`deck-card-${card.id}`}
                  aria-label={`Adicionar ${card.name}. Possui ${ownedCopies}; ${inDeck} no deck. Segure para ver a carta.`}
                  title={supported ? undefined : 'Efeito ainda não implementado nesta demo'}
                >
                  <span className="dk-row__art">
                    <CardView cardId={card.id} showIcons={false} />
                  </span>
                  <span className="dk-row__copy">
                    <strong>{card.name}</strong>
                    <small>
                      {KIND_PT[card.kind]}
                      {card.kind === 'monster' ? ` · ${card.type} · ${card.atk}/${card.def}` : ''}
                    </small>
                    {!supported ? <em className="dk-row__warn">NÃO JOGÁVEL NA DEMO</em> : null}
                  </span>
                  <span className="dk-row__counts">
                    {dropped > 0 ? <b className="dk-tag dk-tag--drop">DROP ×{dropped}</b> : null}
                    <span>×{ownedCopies}</span>
                    {inDeck > 0 ? <small>{inDeck}/{MAX_COPIES} no deck</small> : null}
                  </span>
                  <span className="dk-row__add" aria-hidden>
                    {inDeck > 0 ? <Minus size={14} /> : <Plus size={15} />}
                  </span>
                  {isFresh ? <span className="dk-new-badge" data-testid={`deck-new-${card.id}`}>NOVA</span> : null}
                </button>
              );
            })}
          </div>
          {draggingKey !== null ? (
            <div className="dk-dropzone" aria-hidden="true" data-testid="deck-dropzone">
              <span className="dk-dropzone__label">SOLTE AQUI PARA REMOVER DO DECK</span>
            </div>
          ) : null}
        </section>

        <section className="dk-panel dk-panel--deck" aria-label="Seu deck" data-testid="deck-list">
          <header className="dk-head">
            <h2>SEU DECK</h2>
            <span className={`dk-count${draft.length === DECK_SIZE ? ' is-complete' : ''}`} data-testid="deck-count">
              {draft.length}<small> / {DECK_SIZE}</small>
            </span>
          </header>

          <div className="dk-toolbar">
            <label className="dk-sort">
              <select
                value={deckSort}
                onChange={(event) => setDeckSort(event.target.value as SortMode)}
                aria-label="Classificar deck"
                data-testid="deck-sort"
              >
                <option value="id">Nº da carta</option>
                <option value="name">Nome</option>
                <option value="atk">ATK</option>
              </select>
            </label>
            <div className="dk-actions">
              <button
                type="button"
                className="friends-btn dk-btn"
                onClick={handleRestoreStarter}
                data-testid="deck-restore-starter"
              >
                <RefreshCw size={14} aria-hidden /> RESTAURAR
              </button>
              <button
                type="button"
                className="friends-btn dk-btn is-danger"
                onClick={clearDeck}
                disabled={draft.length === 0}
                data-testid="deck-clear"
              >
                LIMPAR
              </button>
            </div>
          </div>

          <div className="dk-status" aria-live="polite">
            {errors.length > 0 ? <span className="is-error">{errors.slice(0, 2).join(' · ')}</span> : null}
          </div>

          <div className="dk-list dk-grid" role="list">
            {sortedDraft.length === 0 ? (
              <div className="dk-empty">
                <strong>Seu deck está vazio.</strong>
                <span>Toque em uma carta da coleção para adicioná-la.</span>
              </div>
            ) : sortedDraft.map(({ card, tileKey }, index) => (
                <button
                  type="button"
                  key={tileKey}
                  className={`dk-tile${draggingKey === tileKey ? ' is-dragging' : ''}`}
                  onClick={() => openDeckPreview(index)}
                  onPointerDown={(event) => beginDrag(event, { key: tileKey, index, cardId: card.id })}
                  onContextMenu={(event) => event.preventDefault()}
                  onDragStart={(event) => event.preventDefault()}
                  aria-label={`${card.name}. Toque para ver a carta; arraste até a coleção para remover.`}
                  data-testid={`deck-remove-${card.id}`}
                >
                  <CardView cardId={card.id} showIcons={false} />
                </button>
            ))}
          </div>
          <p className="dk-hint">Toque para ver a carta · Arraste até a coleção para remover</p>
        </section>
      </div>
      </div>

      {preview && previewEntry ? (
        <DeckCardPreview
          card={previewEntry.card}
          source={preview.source}
          ownedCopies={owned[previewEntry.card.id] ?? 0}
          inDeck={deckCounts.get(previewEntry.card.id) ?? 0}
          supported={isSupported(previewEntry.card)}
          addBlockedReason={deckAddBlockReason(previewEntry.card, owned[previewEntry.card.id] ?? 0, deckCounts.get(previewEntry.card.id) ?? 0, draft.length, isSupported(previewEntry.card))}
          position={`${preview.source === 'deck' ? 'SEU DECK' : 'COLEÇÃO'} · ${preview.index + 1} DE ${previewLength}`}
          canNavigate={previewLength > 1}
          onAdd={() => addCard(previewEntry.card)}
          onRemove={removeFromPreview}
          onPrev={() => stepPreview(-1)}
          onNext={() => stepPreview(1)}
          onClose={() => setPreview(null)}
        />
      ) : null}

      {ghost ? createPortal(
        <div
          className={`dk-ghost${ghost.over ? ' is-over' : ''}`}
          style={{ left: ghost.x, top: ghost.y, width: ghost.width, height: ghost.height }}
          aria-hidden="true"
          data-testid="deck-drag-ghost"
        >
          <CardView cardId={ghost.cardId} showIcons={false} />
        </div>,
        document.body,
      ) : null}

      {notice ? (
        <div key={notice} className="dk-notice" role="status" aria-live="polite">
          {notice}
        </div>
      ) : null}
    </main>
  );
}
