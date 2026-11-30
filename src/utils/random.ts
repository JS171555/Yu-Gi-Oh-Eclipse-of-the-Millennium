/**
 * Reimplementação exata do RNG de Forbidden Memories (RNG.java do YGOFM-gamedata):
 * LCG de 32 bits `seed = 0x41C64E6D * seed + 0x3039`, retornando 15 bits altos.
 * O estado é um objeto simples para poder ser guardado dentro do GameState.
 */
export interface RngState {
  seed: number;
  delta: number;
}

export function createRng(seed: number, delta = 0): RngState {
  return { seed: seed | 0, delta };
}

/** Avança o RNG (muta o estado) e devolve um inteiro de 0 a 32767. */
export function rand(rng: RngState): number {
  rng.delta++;
  rng.seed = (Math.imul(0x41c64e6d, rng.seed) + 0x3039) | 0;
  return (rng.seed >>> 16) & 0x7fff;
}

/** Semente aleatória de 32 bits para novas partidas (única fonte de não-determinismo do app). */
export function randomSeed(): number {
  if (typeof crypto !== 'undefined' && 'getRandomValues' in crypto) {
    return crypto.getRandomValues(new Int32Array(1))[0] ?? 0;
  }
  return (Math.random() * 0x100000000) | 0;
}
