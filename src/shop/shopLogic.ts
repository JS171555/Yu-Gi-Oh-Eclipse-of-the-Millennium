import type { Card } from '../types/card';

/**
 * Regras puras da Card Shop usadas pela interface. O SERVIDOR (funções shop_* no
 * Supabase) é quem decide de verdade; estas funções só espelham as regras para
 * orientar o jogador antes de chamar a RPC. Nunca determinam saldo nem posse.
 */

export const SHOP_PRICE_MIN = 1;
export const SHOP_PRICE_MAX = 1_000_000;

export type ShopCategory = 'all' | 'monster' | 'magic' | 'equip' | 'trap' | 'ritual';

export const SHOP_CATEGORIES: ReadonlyArray<{ id: ShopCategory; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'monster', label: 'Monstros' },
  { id: 'magic', label: 'Magias' },
  { id: 'equip', label: 'Equip' },
  { id: 'trap', label: 'Armadilhas' },
  { id: 'ritual', label: 'Rituais' },
];

export const KIND_LABEL: Readonly<Record<Card['kind'], string>> = {
  monster: 'Monstro', magic: 'Magia', equip: 'Equip', trap: 'Armadilha', ritual: 'Ritual',
};

/** Valor de venda: SEMPRE o nível da carta (nunca `stars`, que são as Estrelas Guardiãs). */
export function saleValue(card: Pick<Card, 'level'>): number {
  return card.level;
}

/** O banco não distingue monstros de efeito; todo monstro do catálogo é "normal". */
export function isSaleEligibleKind(card: Pick<Card, 'kind'>): boolean {
  return card.kind === 'monster';
}

export function canAfford(stars: number, price: number): boolean {
  return Number.isSafeInteger(stars) && Number.isSafeInteger(price) && price >= SHOP_PRICE_MIN && stars >= price;
}

export function matchesCategory(card: Pick<Card, 'kind'>, category: ShopCategory): boolean {
  return category === 'all' || card.kind === category;
}

export function filterCards<T extends Card>(list: readonly T[], category: ShopCategory, query: string): T[] {
  const needle = query.trim().toLocaleLowerCase('pt-BR');
  return list.filter((card) => matchesCategory(card, category)
    && (needle === '' || card.name.toLocaleLowerCase('pt-BR').includes(needle) || String(card.id) === needle));
}

/** Converte o texto do campo de preço em Stars inteiros válidos (ou null). */
export function parsePrice(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d{1,7}$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= SHOP_PRICE_MIN && value <= SHOP_PRICE_MAX ? value : null;
}

/** Espelho da regra do servidor: vender não pode deixar o deck/rascunho sem cópias. */
export function sellBlockedByDeck(cardId: number, owned: number, deck: readonly number[], draftDeck: readonly number[]): boolean {
  const used = Math.max(deck.filter((id) => id === cardId).length, draftDeck.filter((id) => id === cardId).length);
  return used > owned - 1;
}

const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  insufficient_stars: 'Stars insuficientes para esta compra.',
  not_for_sale: 'Esta carta não está mais à venda.',
  collection_limit: 'Você já possui o máximo de cópias desta carta.',
  not_sellable: 'Esta carta não pode ser vendida.',
  no_eligible_copy: 'Você não tem cópias elegíveis: só monstros obtidos por drops podem ser vendidos.',
  not_owned: 'Você não possui esta carta.',
  card_in_deck: 'Esta carta é necessária no seu deck. Remova-a do deck antes de vender.',
  save_not_ready: 'Sua conta ainda está sincronizando. Tente novamente em instantes.',
  forbidden: 'Você não tem permissão para esta ação.',
  invalid_price: `Informe um preço inteiro entre ${SHOP_PRICE_MIN} e ${SHOP_PRICE_MAX.toLocaleString('pt-BR')} Stars.`,
  unknown_card: 'Carta desconhecida.',
  request_id_reuse: 'Operação inválida. Tente novamente.',
};

/** Traduz o código devolvido pelo banco para uma mensagem clara. */
export function describeShopError(error: unknown): string {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  for (const [code, text] of Object.entries(ERROR_MESSAGES)) if (raw.includes(code)) return text;
  if (/network|fetch|failed to/i.test(raw)) return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
  return 'Não foi possível concluir a operação. Tente novamente.';
}

/** Erros definitivos do servidor: a operação foi recusada e o id de idempotência pode ser descartado. */
export function isDefinitiveShopError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : '';
  return Object.keys(ERROR_MESSAGES).some((code) => raw.includes(code));
}

/**
 * Ordem da aba Loja: destaques primeiro, depois as adições mais recentes; empates mantêm a ordem do catálogo.
 * (`Array.prototype.sort` é estável.)
 */
export function sortStoreEntries<T extends { featured: boolean; addedAt?: number }>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => Number(b.featured) - Number(a.featured) || (b.addedAt ?? 0) - (a.addedAt ?? 0));
}

/** Ordem da aba Vender: cartas que podem ser vendidas agora vêm antes das bloqueadas pelo deck; o resto mantém a ordem. */
export function sortSellEntries<T>(entries: readonly T[], isBlocked: (entry: T) => boolean): T[] {
  return [...entries].sort((a, b) => Number(isBlocked(a)) - Number(isBlocked(b)));
}
