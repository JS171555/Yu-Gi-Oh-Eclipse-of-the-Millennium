import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { db } from '../data';
import { DECK_SIZE, MAX_COPIES } from '../engine/deckManager';
import { isSupported } from '../engine/cardEffects';
import { useCollectionStore, validateCollectionDeck } from '../store/collectionStore';
import { useNewCardsStore } from '../store/newCardsStore';
import { ArrowLeft, Minus, Plus, RefreshCw, X } from '../ui/icons';
import { KIND_PT } from '../ui/labels';
import type { Card } from '../types/card';
import { CardView } from './CardView';

type CollectionTab = 'drops' | 'all';
type SortMode = 'id' | 'name' | 'atk';

const NOTICE_MS = 2200;
const ROUTE_EXIT_MS = 260;

function compareCards(a: Card, b: Card, mode: SortMode): number {
  if (mode === 'name') return a.name.localeCompare(b.name, 'pt-BR');
  if (mode === 'atk') return b.atk - a.atk || a.name.localeCompare(b.name, 'pt-BR');
  return a.id - b.id;
}

function sortCards(cards: Card[], mode: SortMode): Card[] {
  return [...cards].sort((a, b) => compareCards(a, b, mode));
}

/** Envolve a linha da coleção: depois de ficar visível por um instante, a carta é considerada vista (selo some). */
const NEW_SEEN_MS = 1800;
function NewCardWatcher({ active, onSeen, children }: { active: boolean; onSeen: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const seenRef = useRef(onSeen);
  seenRef.current = onSeen;
  useEffect(() => {
    const node = ref.current;
    if (!active || !node || typeof IntersectionObserver === 'undefined') return undefined;
    let timer: number | null = null;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        if (timer === null) timer = window.setTimeout(() => seenRef.current(), NEW_SEEN_MS);
      } else if (timer !== null) { window.clearTimeout(timer); timer = null; }
    }, { threshold: 0.6 });
    observer.observe(node);
    return () => { observer.disconnect(); if (timer !== null) window.clearTimeout(timer); };
  }, [active]);
  return <div ref={ref} className="deck-collection-item" role="listitem">{children}</div>;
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
  const leavingRef = useRef(false);
  const noticeTimer = useRef<number | null>(null);
  const leaveTimer = useRef<number | null>(null);

  useEffect(() => () => {
    if (noticeTimer.current !== null) window.clearTimeout(noticeTimer.current);
    if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current);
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
    updateDraft([...draft, card.id]);
  }

  function removeAt(index: number) {
    if (index < 0) return;
    updateDraft(draft.filter((_, i) => i !== index));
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
      className={`deck-editor${leaving ? ' is-leaving' : ''}`}
      data-testid="deck-editor"
      aria-label="Editar Deck"
    >
      <div className="deck-editor__landscape" aria-hidden="true" />
      <div className="deck-editor__vignette" aria-hidden="true" />

      <header className="screen-header deck-editor__header">
        <button
          type="button"
          className="deck-editor__back btn-ghost btn-menu-return screen-return"
          onClick={handleBack}
          disabled={leaving}
          aria-label={backLabel}
          data-testid="deck-back"
        >
          <ArrowLeft size={18} aria-hidden />
          <span>{backLabel}</span>
        </button>
        <h1 className="screen-title deck-editor__title">DECK</h1>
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
                <NewCardWatcher key={card.id} active={isFresh} onSeen={() => acknowledgeNew(card.id)}>
                <button
                  type="button"
                  className={`deck-collection-row${canAdd ? '' : ' is-disabled'}${isFresh ? ' is-new' : ''}`}
                  onClick={() => { acknowledgeNew(card.id); addCard(card); }}
                  disabled={!canAdd}
                  data-testid={`deck-card-${card.id}`}
                  aria-label={`Adicionar ${card.name}. Possui ${ownedCopies}; ${inDeck} no deck.`}
                  title={supported ? undefined : 'Efeito ainda não implementado nesta demo'}
                >
                  <span className="deck-collection-row__art">
                    <CardView cardId={card.id} showIcons={false} />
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
                  {isFresh ? <span className="deck-new-badge" data-testid={`deck-new-${card.id}`}>NOVA</span> : null}
                </button>
                </NewCardWatcher>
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
                data-testid="deck-restore-starter"
              >
                <RefreshCw size={14} aria-hidden /> RESTAURAR
              </button>
              <button
                type="button"
                className="btn-ghost deck-small-button"
                onClick={clearDeck}
                disabled={draft.length === 0}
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
            ) : sortedDraft.map(({ card, originalIndex, tileKey }) => (
                <button
                  type="button"
                  key={tileKey}
                  className="deck-tile"
                  onClick={() => removeAt(originalIndex)}
                  aria-label={`Remover ${card.name} do deck`}
                  data-testid={`deck-remove-${card.id}`}
                  title={`Remover ${card.name}`}
                >
                  <CardView cardId={card.id} showIcons={false} />
                  <span className="deck-tile__remove" aria-hidden><X size={12} /></span>
                </button>
            ))}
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
