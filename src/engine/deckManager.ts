import { db } from '../data/index.ts';
import { isSupported } from './cardEffects';
import { rand, type RngState } from '../utils/random';
import { shuffleDeck } from '../utils/shuffle';

export const DECK_SIZE = 40;
export const MAX_COPIES = 3;

/**
 * Gera o deck de um duelista exatamente como o jogo (Deck.createDuelistDeck):
 * sorteia `rand() % 2048` no pool de deck, em ordem de ID, aceitando no máximo
 * 3 cópias por carta, até completar 40. Pool que "cai fora do fim" ou cartas
 * 721/722 são ignoradas (regra do original; não ocorre nos dados vanilla).
 */
export function createDuelistDeck(duelistId: number, rng: RngState): number[] {
  const pool = db.getDeckPool(duelistId);
  const deck: number[] = [];
  const counts = new Map<number, number>();
  while (deck.length < DECK_SIZE) {
    let r = rand(rng) % 2048;
    let dropped: number | null = null;
    for (const [cardId, prob] of pool) {
      r -= prob;
      if (r < 0) {
        dropped = cardId;
        break;
      }
    }
    if (dropped === null || dropped === 721 || dropped === 722) continue;
    const n = counts.get(dropped) ?? 0;
    if (n < MAX_COPIES) {
      counts.set(dropped, n + 1);
      deck.push(dropped);
    }
  }
  return deck;
}

/** Valida um deck: 40 cartas, ≤3 cópias por carta e (opcionalmente) só cartas suportadas pelo motor. */
export function validateDeck(cardIds: readonly number[], opts: { requireSupported?: boolean } = {}): string[] {
  const errors: string[] = [];
  if (cardIds.length !== DECK_SIZE) errors.push(`O deck tem ${cardIds.length} cartas (esperado ${DECK_SIZE})`);
  const counts = new Map<number, number>();
  for (const id of cardIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const [id, n] of counts) {
    const card = db.getCard(id);
    if (n > MAX_COPIES) errors.push(`${card.name}: ${n} cópias (máx. ${MAX_COPIES})`);
    if (opts.requireSupported && !isSupported(card)) errors.push(`${card.name}: carta não suportada pelo motor`);
  }
  return errors;
}

export interface DealtDecks {
  player: number[];
  opponent: number[];
}

/**
 * Sequência original de preparação (DeckTest.verifyShuffle): o deck do jogador,
 * ordenado por ID, é embaralhado; em seguida o deck do duelista é gerado e embaralhado,
 * ambos consumindo o mesmo RNG.
 */
export function prepareDecks(playerDeck: readonly number[], duelistId: number, rng: RngState, opponentDeck?: readonly number[]): DealtDecks {
  const sorted = [...playerDeck].sort((a, b) => a - b);
  const player = shuffleDeck(sorted, rng);
  const opponent = shuffleDeck(opponentDeck ? [...opponentDeck].sort((a, b) => a - b) : createDuelistDeck(duelistId, rng), rng);
  return { player, opponent };
}
