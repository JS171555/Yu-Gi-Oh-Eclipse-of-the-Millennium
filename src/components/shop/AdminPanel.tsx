import { useEffect, useMemo, useState } from 'react';
import { db } from '../../data';
import { CardView } from '../CardView';
import { KIND_LABEL, SHOP_CATEGORIES, SHOP_PRICE_MAX, SHOP_PRICE_MIN, filterCards, parsePrice, type ShopCategory } from '../../shop/shopLogic';
import { useShopStore } from '../../shop/shopStore';
import type { AdminItem } from '../../shop/shopApi';

const PAGE = 48;

/** Gestão do catálogo. Só é montado para administradores; o servidor revalida cada operação. */
export function AdminPanel() {
  const items = useShopStore((s) => s.adminItems);
  const busy = useShopStore((s) => s.busy);
  const loadAdmin = useShopStore((s) => s.loadAdmin);
  const [category, setCategory] = useState<ShopCategory>('all');
  const [query, setQuery] = useState('');
  const [onlyListed, setOnlyListed] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  useEffect(() => { void loadAdmin(); }, [loadAdmin]);

  const byCard = useMemo(() => new Map(items.map((item) => [item.cardId, item])), [items]);
  const filtered = useMemo(() => {
    const list = filterCards(db.cards, category, query);
    return onlyListed ? list.filter((card) => byCard.has(card.id)) : list;
  }, [category, query, onlyListed, byCard]);
  const published = items.filter((item) => item.published).length;

  return (
    <section className="shop-admin" aria-labelledby="shop-admin-title" data-testid="shop-admin">
      <header className="shop-admin__head">
        <div><h2 id="shop-admin-title">Gestão da loja</h2><p>{published} {published === 1 ? "publicada" : "publicadas"} · {items.length - published} em rascunho · {db.cards.length} cartas no banco</p></div>
      </header>
      <div className="shop-toolbar">
        <input className="shop-search" type="search" placeholder="Buscar por nome ou número…" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }} aria-label="Buscar cartas" />
        <div className="shop-chips" role="group" aria-label="Categoria">
          {SHOP_CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={`shop-chip${category === c.id ? ' is-active' : ''}`} aria-pressed={category === c.id} onClick={() => { setCategory(c.id); setLimit(PAGE); }}>{c.label}</button>
          ))}
          <button type="button" className={`shop-chip${onlyListed ? ' is-active' : ''}`} aria-pressed={onlyListed} onClick={() => { setOnlyListed((v) => !v); setLimit(PAGE); }}>Só no catálogo</button>
        </div>
      </div>
      {filtered.length === 0 ? <p className="shop-empty">Nenhuma carta encontrada.</p> : (
        <ul className="shop-admin__list">
          {filtered.slice(0, limit).map((card) => <AdminRow key={card.id} cardId={card.id} item={byCard.get(card.id)} disabled={busy !== null} />)}
        </ul>
      )}
      {filtered.length > limit ? <button type="button" className="shop-btn shop-btn--ghost shop-more" onClick={() => setLimit((n) => n + PAGE)}>Mostrar mais ({filtered.length - limit})</button> : null}
    </section>
  );
}

function AdminRow({ cardId, item, disabled }: { cardId: number; item: AdminItem | undefined; disabled: boolean }) {
  const card = db.getCard(cardId);
  const adminSave = useShopStore((s) => s.adminSave);
  const adminRemove = useShopStore((s) => s.adminRemove);
  const adminFeature = useShopStore((s) => s.adminFeature);
  const [price, setPrice] = useState(item ? String(item.price) : '');
  useEffect(() => { setPrice(item ? String(item.price) : ''); }, [item?.price]);
  const valid = parsePrice(price) !== null;
  const dirty = item ? String(item.price) !== price.trim() : price.trim() !== '';
  const status = !item ? 'Fora da loja' : item.published ? 'À venda' : 'Rascunho';
  return (
    <li className={`shop-admin__row${item?.published ? ' is-live' : ''}`} data-testid="admin-row" data-card-id={card.id}>
      <div className="shop-admin__art"><CardView cardId={card.id} showIcons={false} /></div>
      <div className="shop-admin__info">
        <strong title={card.name}>{card.name}</strong>
        <span>#{card.id} · {KIND_LABEL[card.kind]}{card.kind === 'monster' ? ` · Nível ${card.level}` : ''}</span>
        <span className={`shop-badge shop-badge--${!item ? 'off' : item.published ? 'live' : 'draft'}`}>{status}{item?.featured ? ' · Destaque' : ''}</span>
      </div>
      <label className="shop-admin__price">
        <span>Preço (Stars)</span>
        <input type="text" inputMode="numeric" value={price} placeholder={`${SHOP_PRICE_MIN}–${SHOP_PRICE_MAX.toLocaleString('pt-BR')}`} onChange={(e) => setPrice(e.target.value)} aria-invalid={price !== '' && !valid} />
      </label>
      <div className="shop-admin__actions">
        {item?.published ? (
          <>
            <button type="button" className="shop-btn shop-btn--primary" disabled={disabled || !valid || !dirty} onClick={() => void adminSave(card.id, price, true)}>Salvar preço</button>
            <button type="button" className="shop-btn shop-btn--ghost" disabled={disabled} onClick={() => void adminSave(card.id, String(item.price), false)}>Despublicar</button>
          </>
        ) : (
          <button type="button" className="shop-btn shop-btn--primary" disabled={disabled || !valid} onClick={() => void adminSave(card.id, price, true)}>Publicar</button>
        )}
        {item && !item.published ? <button type="button" className="shop-btn shop-btn--ghost" disabled={disabled || !valid || !dirty} onClick={() => void adminSave(card.id, price, false)}>Salvar rascunho</button> : null}
        {item ? <button type="button" className={`shop-btn shop-btn--ghost shop-btn--feature${item.featured ? ' is-on' : ''}`} aria-pressed={item.featured} disabled={disabled} onClick={() => void adminFeature(card.id, !item.featured)}>{item.featured ? '★ Em destaque' : '☆ Destacar'}</button> : null}
        {item ? <button type="button" className="shop-btn shop-btn--danger" disabled={disabled} onClick={() => void adminRemove(card.id)}>Remover</button> : null}
      </div>
    </li>
  );
}
