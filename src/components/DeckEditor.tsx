import { useMemo, useState } from 'react';
import { db } from '../data';
import { DECK_SIZE, MAX_COPIES } from '../engine/deckManager';
import { isSupported } from '../engine/cardEffects';
import { useCollectionStore, validateCollectionDeck } from '../store/collectionStore';
import { ArrowLeft, Minus, Plus, RefreshCw, Save, Search, X } from '../ui/icons';
import { KIND_PT } from '../ui/labels';
import type { Card } from '../types/card';
import { CardView } from './CardView';

type CollectionTab = 'drops' | 'all';
type SortMode = 'id' | 'name' | 'atk';

function sortCards(cards: Card[], mode: SortMode): Card[] {
  return [...cards].sort((a, b) => {
    if (mode === 'name') return a.name.localeCompare(b.name, 'pt-BR');
    if (mode === 'atk') return b.atk - a.atk || a.name.localeCompare(b.name, 'pt-BR');
    return a.id - b.id;
  });
}

function countById(ids: readonly number[]): Map<number, number> {
  const counts = new Map<number, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

/**
 * Editor de deck do jogador. O rascunho só vai para o duelo depois de salvo
 * com 40 cartas, no máximo 3 cópias de cada e apenas cartas possuídas.
 *
 * Layout: no mobile a coleção (cartas dropadas) fica acima e o deck abaixo;
 * no desktop o deck fica à esquerda e a coleção à direita (ver index.css).
 */
export function DeckEditor({ onBack }: { onBack: () => void }) {
  const owned = useCollectionStore((s) => s.owned);
  const drops = useCollectionStore((s) => s.drops);
  const savedDeck = useCollectionStore((s) => s.deck);
  const saveDeck = useCollectionStore((s) => s.saveDeck);
  const restoreStarterDeck = useCollectionStore((s) => s.restoreStarterDeck);
  const [draft, setDraft] = useState<number[]>(() => [...savedDeck]);
  const [tab, setTab] = useState<CollectionTab>('drops');
  const [search, setSearch] = useState('');
  const [collectionSort, setCollectionSort] = useState<SortMode>('id');
  const [deckSort, setDeckSort] = useState<SortMode>('id');
  const [notice, setNotice] = useState<string | null>(null);

  const dropCounts = useMemo(() => countById(drops), [drops]);
  const deckCounts = useMemo(() => countById(draft), [draft]);
  const errors = useMemo(() => validateCollectionDeck(draft, owned), [draft, owned]);
  const dirty = useMemo(
    () => draft.length !== savedDeck.length || draft.some((id, i) => id !== savedDeck[i]),
    [draft, savedDeck],
  );

  const ownedCards = useMemo(() => {
    const ids = Object.keys(owned)
      .map(Number)
      .filter((id) => (owned[id] ?? 0) > 0);
    const cards = ids.map((id) => db.getCard(id));
    const filtered = cards.filter((card) => {
      if (tab === 'drops' && (dropCounts.get(card.id) ?? 0) === 0) return false;
      return card.name.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR'));
    });
    return sortCards(filtered, collectionSort);
  }, [owned, tab, search, collectionSort, dropCounts]);

  const sortedDraft = useMemo(
    () => sortCards(draft.map((id) => db.getCard(id)), deckSort),
    [draft, deckSort],
  );

  const uniqueDrops = dropCounts.size;
  const totalDrops = drops.length;

  function showNotice(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2200);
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
    setDraft((current) => [...current, card.id]);
    showNotice(`${card.name} adicionada ao deck.`);
  }

  function removeAt(index: number) {
    const card = db.getCard(draft[index] as number);
    setDraft((current) => current.filter((_, i) => i !== index));
    showNotice(`${card.name} voltou para a coleção.`);
  }

  function handleSave() {
    const result = saveDeck(draft);
    if (result.length > 0) {
      showNotice(result[0] ?? 'Não foi possível salvar o deck.');
      return;
    }
    showNotice('Deck salvo. Ele será usado no próximo duelo.');
  }

  function loadStarter() {
    setDraft([...db.starterDeck.cards]);
    setDeckSort('id');
    showNotice('Deck inicial carregado. Salve para confirmar.');
  }

  function handleRestoreStarter() {
    restoreStarterDeck();
    setDraft([...db.starterDeck.cards]);
    setDeckSort('id');
    showNotice('Deck inicial restaurado e salvo.');
  }

  return (
    <main className="deck-editor" data-testid="deck-editor" aria-label="Editar Deck">
      <div className="deck-editor__landscape" aria-hidden="true" />
      <div className="deck-editor__vignette" aria-hidden="true" />

      <header className="deck-editor__header">
        <button
          type="button"
          className="deck-editor__back btn-ghost"
          onClick={onBack}
          aria-label="Voltar ao menu principal"
          data-testid="deck-back"
        >
          <ArrowLeft size={18} aria-hidden />
          <span>MENU</span>
        </button>
        <div className="deck-editor__heading">
          <p>MONTE SEU DECK</p>
          <h1>DECK</h1>
        </div>
        <div className="deck-editor__header-actions">
          <span className={`deck-editor__counter${draft.length === DECK_SIZE ? ' is-complete' : ''}`} data-testid="deck-count">
            {draft.length}<i>/</i>{DECK_SIZE}
          </span>
          <button
            type="button"
            className="btn-gold deck-editor__save"
            onClick={handleSave}
            disabled={errors.length > 0 || !dirty}
            data-testid="deck-save"
            aria-label="Salvar deck"
          >
            <Save size={17} aria-hidden />
            <span>SALVAR</span>
          </button>
        </div>
      </header>

      <div className="deck-editor__body">
        <section className="deck-panel deck-panel--collection" aria-label="Cartas dropadas e coleção" data-testid="deck-collection">
          <header className="deck-panel__header">
            <div>
              <p className="deck-panel__eyebrow">BAÚ DO DUELISTA</p>
              <h2>{tab === 'drops' ? 'CARTAS DROPADAS' : 'TODAS AS CARTAS'}</h2>
            </div>
            <span className="deck-panel__badge" title="Cartas únicas obtidas em drops">
              {uniqueDrops}<small> drops</small>
            </span>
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
            <label className="deck-search">
              <Search size={15} aria-hidden />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar carta"
                aria-label="Buscar carta na coleção"
                data-testid="deck-search"
              />
            </label>
            <label className="deck-sort">
              <span>Ordenar</span>
              <select
                value={collectionSort}
                onChange={(event) => setCollectionSort(event.target.value as SortMode)}
                aria-label="Ordenar coleção"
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
                    <span>Ajuste a busca para ver sua coleção.</span>
                  </>
                )}
              </div>
            ) : ownedCards.map((card) => {
              const ownedCopies = owned[card.id] ?? 0;
              const inDeck = deckCounts.get(card.id) ?? 0;
              const dropped = dropCounts.get(card.id) ?? 0;
              const supported = isSupported(card);
              const canAdd = supported && draft.length < DECK_SIZE && inDeck < MAX_COPIES && inDeck < ownedCopies;
              return (
                <button
                  type="button"
                  key={card.id}
                  className={`deck-collection-row${canAdd ? '' : ' is-disabled'}`}
                  onClick={() => addCard(card)}
                  disabled={!canAdd}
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

          <footer className="deck-panel__footnote">
            <span>Coleção: {Object.keys(owned).length} cartas únicas · {drops.length} drops</span>
            <span>Drops oficiais de Simon Muran</span>
          </footer>
        </section>

        <section className="deck-panel deck-panel--deck" aria-label="Seu deck atual" data-testid="deck-list">
          <header className="deck-panel__header">
            <div>
              <p className="deck-panel__eyebrow">DECK ATUAL</p>
              <h2>SEU DECK</h2>
            </div>
            <span className={`deck-panel__badge${draft.length === DECK_SIZE ? ' is-complete' : ''}`}>
              {draft.length}<small> / {DECK_SIZE}</small>
            </span>
          </header>

          <div className="deck-panel__toolbar">
            <label className="deck-sort">
              <span>Organizar</span>
              <select
                value={deckSort}
                onChange={(event) => setDeckSort(event.target.value as SortMode)}
                aria-label="Organizar deck"
                data-testid="deck-sort"
              >
                <option value="id">Nº da carta</option>
                <option value="name">Nome</option>
                <option value="atk">ATK</option>
              </select>
            </label>
            <div className="deck-deck-actions">
              <button type="button" className="btn-ghost deck-small-button" onClick={loadStarter} data-testid="deck-load-starter">
                <RefreshCw size={14} aria-hidden /> INICIAL
              </button>
              <button type="button" className="btn-ghost deck-small-button" onClick={handleRestoreStarter} data-testid="deck-restore-starter">
                RESTAURAR
              </button>
              <button
                type="button"
                className="btn-ghost deck-small-button"
                onClick={() => setDraft([])}
                disabled={draft.length === 0}
                data-testid="deck-clear"
              >
                LIMPAR
              </button>
            </div>
          </div>

          <div className="deck-validation" aria-live="polite">
            {errors.length === 0 ? (
              <span className="is-ok">Deck válido · 40 cartas · máximo de 3 cópias</span>
            ) : (
              <span className="is-error">{errors.slice(0, 2).join(' · ')}</span>
            )}
            {dirty ? <em>Alterações não salvas</em> : <em className="is-saved">Salvo</em>}
          </div>

          <div className="deck-panel__list deck-grid" role="list">
            {sortedDraft.length === 0 ? (
              <div className="deck-empty">
                <strong>Seu deck está vazio.</strong>
                <span>Toque em uma carta da coleção para adicioná-la.</span>
              </div>
            ) : sortedDraft.map((card, index) => (
              <button
                type="button"
                key={`${card.id}-${index}`}
                className="deck-tile"
                onClick={() => removeAt(draft.indexOf(card.id))}
                aria-label={`Remover ${card.name} do deck`}
                data-testid={`deck-remove-${card.id}`}
                title={`Remover ${card.name}`}
              >
                <CardView cardId={card.id} />
                <span className="deck-tile__remove" aria-hidden><X size={12} /></span>
              </button>
            ))}
          </div>

          <footer className="deck-panel__footnote deck-panel__footnote--rules">
            <span>Regras: 40 cartas · até 3 cópias · somente cartas possuídas</span>
            <span>A ordem não altera o embaralhamento do duelo</span>
          </footer>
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
