import { rand, type RngState } from './random';

/**
 * Embaralhamento original do jogo (Deck.shuffle): 160 trocas de posições
 * `rand() % 40`. Opera sobre uma cópia e devolve o novo array.
 */
export function shuffleDeck<T>(cards: readonly T[], rng: RngState): T[] {
  if (cards.length !== 40) throw new Error(`O embaralhamento original exige 40 cartas (recebeu ${cards.length})`);
  const out = [...cards];
  for (let i = 0; i < 160; i++) {
    const x = rand(rng) % 40;
    const y = rand(rng) % 40;
    const holder = out[x] as T;
    out[x] = out[y] as T;
    out[y] = holder;
  }
  return out;
}
