import { useShopAlertStore } from '../../store/shopAlertStore';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, Search } from '../../ui/icons';
import { db } from '../../data';
import { isSupabaseConfigured, useAuthStore } from '../../store/authStore';
import { useCollectionStore } from '../../store/collectionStore';
import { useShopStore } from '../../shop/shopStore';
import { SHOP_CATEGORIES, canAfford, filterCards, sellBlockedByDeck, saleValue, sortSellEntries, sortStoreEntries, type ShopCategory } from '../../shop/shopLogic';
import { ShopCardTile } from './ShopCardTile';
import { StarsAmount, StarsBalance } from './StarsBalance';
import { SellDialog } from './SellDialog';
import { PurchaseAchievement } from './PurchaseAchievement';
import { AdminPanel } from './AdminPanel';
import { flyStarsToCounter } from './shopFx';

type Tab = 'buy' | 'sell' | 'admin';

/** Card Shop: comprar com Stars, vender drops elegíveis e (para administradores) gerir o catálogo. */
export function DeckShopScreen({ onBack }: { onBack: () => void }) {
  const user = useAuthStore((s) => s.user);
  const dataRevision = useAuthStore((s) => s.dataRevision);
  const { status, stars, isAdmin, catalog, sellable, busy, notice } = useShopStore();
  const refresh = useShopStore((s) => s.refresh);
  const buy = useShopStore((s) => s.buy);
  const sell = useShopStore((s) => s.sell);
  const dismissNotice = useShopStore((s) => s.dismissNotice);
  const owned = useCollectionStore((s) => s.owned);
  const deck = useCollectionStore((s) => s.deck);
  const draftDeck = useCollectionStore((s) => s.draftDeck);
  const [tab, setTab] = useState<Tab>('buy');
  const [category, setCategory] = useState<ShopCategory>('all');
  const [query, setQuery] = useState('');
  const [selling, setSelling] = useState<number | null>(null);
  // Efeitos: carta recém-comprada, contador congelado durante o voo das estrelas e pulso na chegada.
  const [boughtId, setBoughtId] = useState<number | null>(null);
  const [achievementId, setAchievementId] = useState<number | null>(null);
  const [holdBalance, setHoldBalance] = useState(false);
  const [pulse, setPulse] = useState(0);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    if (boughtId === null) return undefined;
    const timer = window.setTimeout(() => setBoughtId(null), 1500);
    return () => window.clearTimeout(timer);
  }, [boughtId]);

  async function confirmBuy(cardId: number) {
    const ok = await buy(cardId);
    if (ok && mounted.current) { setBoughtId(cardId); setAchievementId(cardId); setPulse((n) => n + 1); }
  }

  // Carrega do servidor ao abrir, ao trocar de conta e quando a aba volta a ficar visível.
  // Sempre revalida ao abrir: dados em cache aparecem de imediato e são trocados pelos do servidor.
  useEffect(() => { if (user) void refresh(); }, [user, dataRevision, refresh]);
  useEffect(() => {
    if (!user) return undefined;
    const onVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [user, refresh]);
  useEffect(() => { if (tab === 'admin' && !isAdmin) setTab('buy'); }, [tab, isAdmin]);
  // Quem está na loja vê o catálogo inteiro: a bolinha do menu não deve voltar por cartas que já apareceram aqui.
  useEffect(() => { if (status === 'ready') useShopAlertStore.getState().markSeen(catalog.map((item) => item.cardId)); }, [status, catalog]);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(dismissNotice, 6000);
    return () => window.clearTimeout(timer);
  }, [notice, dismissNotice]);

  const storeCards = useMemo(() => {
    const prices = new Map(catalog.map((item) => [item.cardId, item.price]));
    const featured = new Set(catalog.filter((item) => item.featured).map((item) => item.cardId));
    const addedAt = new Map(catalog.map((item) => [item.cardId, item.addedAt ?? 0]));
    // Destaques primeiro, depois as cartas adicionadas há menos tempo (empates seguem a ordem do catálogo).
    return sortStoreEntries(filterCards(catalog.map((item) => db.findCard(item.cardId)).filter((c): c is NonNullable<typeof c> => !!c), category, query)
      .map((card) => ({ card, price: prices.get(card.id) ?? 0, featured: featured.has(card.id), addedAt: addedAt.get(card.id) ?? 0 })));
  }, [catalog, category, query]);
  // Cartas vendáveis agora ficam sempre no topo; as bloqueadas pelo deck vão para o fim.
  const sellCards = useMemo(() => sortSellEntries(filterCards(
    Object.entries(sellable).filter(([, n]) => n > 0).map(([id]) => db.findCard(Number(id))).filter((c): c is NonNullable<typeof c> => !!c),
    category, query), (card) => sellBlockedByDeck(card.id, owned[card.id] ?? 0, deck, draftDeck)), [sellable, category, query, owned, deck, draftDeck]);

  const signedOut = !user || !isSupabaseConfigured;
  const tabs: Tab[] = isAdmin ? ['buy', 'sell', 'admin'] : ['buy', 'sell'];
  // Setas ← → trocam de aba (padrão de abas acessíveis); a aba ativa recebe o foco.
  function onTabKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next = tabs[(tabs.indexOf(tab) + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length] as Tab;
    setTab(next);
    window.requestAnimationFrame(() => document.getElementById(`shop-tab-${next}`)?.focus());
  }
  // Aba Vender sem nenhuma carta elegível: só a mensagem, sem busca nem filtros.
  const sellEmpty = tab === 'sell' && status === 'ready' && Object.keys(sellable).length === 0;
  const loading = !signedOut && (status === 'idle' || status === 'loading');

  async function confirmSell() {
    if (selling === null) return;
    // Posição da carta no diálogo e do contador, medidas antes de a venda fechar o diálogo.
    const origin = document.querySelector('[data-sell-art]')?.getBoundingClientRect();
    setHoldBalance(true);
    const ok = await sell(selling);
    if (ok || useShopStore.getState().notice) setSelling(null);
    if (!ok) { setHoldBalance(false); return; }
    const target = document.querySelector('[data-shop-balance-icon]')?.getBoundingClientRect();
    if (origin && target) {
      await flyStarsToCounter(origin, target, () => { if (mounted.current) setPulse((n) => n + 1); });
    } else await new Promise((resolve) => window.setTimeout(resolve, 0));
    if (mounted.current) setHoldBalance(false);
  }

  return (
    <main className={`shop-screen${selling !== null ? ' is-modal-open' : ''}`} data-testid="deck-shop" aria-labelledby="shop-title">
      <div className="profile-screen__backdrop" aria-hidden="true" />
      <div className="shop-shell">
        <header className="screen-header shop-header">
          <button type="button" className="btn-ghost btn-menu-return screen-return shop-back" onClick={onBack} aria-label="Voltar ao menu"><ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" /><span>Voltar ao menu</span></button>
          <h1 id="shop-title" className="screen-title profile-heading shop-title">CARD SHOP</h1>
          {!signedOut ? <StarsBalance stars={stars} hold={holdBalance} pulse={pulse} /> : <span className="shop-header__spacer" />}
        </header>

        {signedOut ? (
          <section className="shop-lock" data-testid="shop-locked">
            <h2>Entre na sua conta para usar a loja</h2>
            <p>Seus Stars e cartas ficam salvos na conta, protegidos no servidor e sincronizados entre dispositivos. {isSupabaseConfigured ? 'Volte ao menu e faça login (ou vincule o Google em Configurações).' : 'A conta não está disponível neste ambiente.'}</p>
          </section>
        ) : (
          <div className="shop-tablet">
            <div className="shop-sticky">
            <nav className="shop-tabs" role="tablist" aria-label="Seções da loja" onKeyDown={onTabKey}>
              <button type="button" role="tab" id="shop-tab-buy" aria-selected={tab === 'buy'} tabIndex={tab === 'buy' ? 0 : -1} className={tab === 'buy' ? 'is-active' : ''} onClick={() => setTab('buy')}><span>Loja</span></button>
              <button type="button" role="tab" id="shop-tab-sell" aria-selected={tab === 'sell'} tabIndex={tab === 'sell' ? 0 : -1} className={tab === 'sell' ? 'is-active' : ''} onClick={() => setTab('sell')}><span>Vender</span>{Object.keys(sellable).length ? <i>{Object.values(sellable).reduce((a, b) => a + b, 0)}</i> : null}</button>
              {isAdmin ? <button type="button" role="tab" id="shop-tab-admin" aria-selected={tab === 'admin'} tabIndex={tab === 'admin' ? 0 : -1} className={`shop-tabs__admin${tab === 'admin' ? ' is-active' : ''}`} onClick={() => setTab('admin')}><span>Administração</span></button> : null}
            </nav>
            {(tab === 'admin' && isAdmin) || sellEmpty ? null : (
              <div className="shop-toolbar">
                <label className="shop-searchbox">
                  <Search size={16} strokeWidth={1.8} aria-hidden="true" />
                  <input className="shop-search" type="search" placeholder="Buscar carta…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Buscar carta" />
                </label>
                <div className="shop-chips" role="group" aria-label="Categoria">
                  {SHOP_CATEGORIES.map((c) => (
                    <button key={c.id} type="button" className={`shop-chip${category === c.id ? ' is-active' : ''}`} aria-pressed={category === c.id} onClick={() => setCategory(c.id)}>{c.label}</button>
                  ))}
                </div>
              </div>
            )}
            </div>

            {notice ? (
              <div className={`shop-notice shop-notice--${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'} data-testid="shop-notice">
                <span>{notice.text}</span><button type="button" onClick={dismissNotice} aria-label="Fechar aviso">×</button>
              </div>
            ) : null}

            {tab === 'admin' && isAdmin ? <AdminPanel /> : (
              <>
                {loading ? (
                  <div className="shop-skeleton" role="status" aria-busy="true">
                    <span className="shop-sr">Carregando a loja…</span>
                    {Array.from({ length: 8 }, (_, i) => <i key={i} className="shop-skeleton__tile" aria-hidden="true" />)}
                  </div>
                )
                  : status === 'error' && catalog.length === 0 ? (
                    <div className="shop-empty"><p>Não foi possível carregar a loja.</p><button type="button" className="shop-btn shop-btn--primary" onClick={() => void refresh()}>Tentar novamente</button></div>
                  ) : tab === 'buy' ? (
                    storeCards.length === 0 ? <p className="shop-empty" data-testid="shop-empty-buy">{catalog.length === 0 ? 'Nenhuma carta está à venda no momento. Volte em breve!' : 'Nenhuma carta encontrada com esse filtro.'}</p> : (
                      <ul className="shop-grid" data-testid="shop-grid">
                        {storeCards.map(({ card, price, featured }, index) => {
                          const affordable = canAfford(stars, price);
                          return (
                            <ShopCardTile key={card.id} index={index} featured={featured} fx={boughtId === card.id ? 'bought' : undefined} cardId={card.id} price={<StarsAmount value={price} className="shop-tile__price" />} footnote={(owned[card.id] ?? 0) > 0 ? `Você possui ${owned[card.id]}` : undefined}>
                              <button type="button" className="shop-btn shop-btn--primary" disabled={!affordable || busy !== null} onClick={() => void confirmBuy(card.id)}>
                                {busy === `buy:${card.id}` ? 'Comprando…' : affordable ? 'Comprar' : 'Stars insuficientes'}
                              </button>
                            </ShopCardTile>
                          );
                        })}
                      </ul>
                    )
                  ) : sellCards.length === 0 ? (
                    <p className="shop-empty" data-testid="shop-empty-sell">{Object.keys(sellable).length === 0 ? 'Você não tem cartas para vender.' : 'Nenhuma carta encontrada com esse filtro.'}</p>
                  ) : (
                    <ul className="shop-grid" data-testid="sell-grid">
                      {sellCards.map((card, index) => {
                        const blocked = sellBlockedByDeck(card.id, owned[card.id] ?? 0, deck, draftDeck);
                        return (
                          <ShopCardTile key={card.id} index={index} cardId={card.id} price={<StarsAmount value={saleValue(card)} className="shop-tile__price" />} footnote={blocked ? 'Em uso no deck: remova-a do deck para vender.' : `${sellable[card.id]} ${sellable[card.id] === 1 ? 'cópia vendável' : 'cópias vendáveis'}`}>
                            <button type="button" className="shop-btn shop-btn--primary" disabled={blocked || busy !== null} onClick={() => setSelling(card.id)}>{blocked ? 'No deck' : 'Vender'}</button>
                          </ShopCardTile>
                        );
                      })}
                    </ul>
                  )}
              </>
            )}
          </div>
        )}
      </div>
      {achievementId !== null ? <PurchaseAchievement key={achievementId} cardId={achievementId} onClose={() => setAchievementId(null)} /> : null}
      {selling !== null ? <SellDialog cardId={selling} busy={busy !== null} onConfirm={() => void confirmSell()} onCancel={() => setSelling(null)} /> : null}
    </main>
  );
}
