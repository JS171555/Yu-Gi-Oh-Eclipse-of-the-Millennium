import { db } from '../data';
import type { RankedMatchRow } from '../ranked/rankedApi';

/** Cálculos de apresentação do perfil. Nenhum valor aqui é gravado: tudo é derivado do que o servidor devolveu. */

export interface MatchEntry {
  id: string;
  won: boolean;
  opponent: string;
  xpDelta: number;
  change: string | undefined;
  at: string;
}

export function toMatchEntries(rows: readonly RankedMatchRow[], userId: string): MatchEntry[] {
  return rows.map((row) => {
    const won = row.winner_id === userId;
    return {
      id: row.match_id,
      won,
      opponent: (won ? row.loser_name : row.winner_name) || 'Duelista',
      xpDelta: won ? row.winner_xp_delta : row.loser_xp_delta,
      change: (won ? row.winner_after : row.loser_after)?.change,
      at: row.created_at,
    };
  });
}

/** Sequência atual (mais recentes primeiro): quantas partidas seguidas do mesmo resultado. */
export function currentStreak(entries: readonly Pick<MatchEntry, 'won'>[]): { won: boolean; length: number } | null {
  if (entries.length === 0) return null;
  const won = entries[0].won;
  let length = 0;
  for (const entry of entries) {
    if (entry.won !== won) break;
    length += 1;
  }
  return { won, length };
}

export function winRate(wins: number, total: number): number {
  return total > 0 ? Math.round((wins / total) * 100) : 0;
}

export function seasonLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  if (!year || !month) return key;
  const text = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, 1)));
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function daysLeft(endsAt: string, now = Date.now()): number {
  return Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / 86_400_000));
}

export function formatMatchDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).replace('.', '');
}

export function memberSince(createdAt: string | undefined | null): string | null {
  if (!createdAt) return null;
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) return null;
  const text = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export interface CollectionSummary { unique: number; total: number; copies: number; deckCards: number; drops: number }

export function collectionSummary(owned: Readonly<Record<number, number>>, deck: readonly number[], drops: readonly number[]): CollectionSummary {
  const ids = Object.keys(owned).map(Number).filter((id) => (owned[id] ?? 0) > 0);
  return {
    unique: ids.length,
    total: db.cards.length,
    copies: ids.reduce((sum, id) => sum + (owned[id] ?? 0), 0),
    deckCards: deck.length,
    drops: drops.length,
  };
}

/** Cartas do deck sem repetição, na ordem em que aparecem (para escolher as favoritas). */
export function uniqueDeckCards(deck: readonly number[]): number[] {
  return [...new Set(deck.filter((id) => !!db.findCard(id)))];
}
