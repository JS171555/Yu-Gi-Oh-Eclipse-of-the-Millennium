/**
 * Histórico de navegação das telas do menu e memória do estado de cada tela.
 *
 * - A pilha guarda de onde o jogador veio, para o "Voltar" reabrir exatamente a tela anterior
 *   (ex.: PvP Online → Editor de Deck → Voltar = PvP Online; Menu → Editor de Deck → Voltar = Menu).
 * - A memória guarda seleção/rascunho e a posição de rolagem de cada tela, restaurados ao voltar.
 */

/** Telas que podem ser o destino de um "Voltar". As demais (intros, diálogos, boas-vindas) nunca entram na pilha. */
export const RETURNABLE_STEPS: readonly string[] = ['menu', 'online', 'free-duel', 'special-events'];

/** Empilha a tela de origem ao abrir uma seção. Origens fora de RETURNABLE_STEPS zeram a pilha (Voltar → menu). */
export function pushHistory<T extends string>(stack: readonly T[], current: T): T[] {
  if (!RETURNABLE_STEPS.includes(current)) return [];
  return stack[stack.length - 1] === current ? [...stack] : [...stack, current];
}

/** Desempilha a tela anterior; com a pilha vazia, cai no `fallback`. */
export function popHistory<T extends string>(stack: readonly T[], fallback: T): { step: T; stack: T[] } {
  if (stack.length === 0) return { step: fallback, stack: [] };
  return { step: stack[stack.length - 1] as T, stack: stack.slice(0, -1) };
}

export interface ScrollEntry {
  /** `window` para a página; senão o seletor do elemento rolável. */
  target: 'window' | { tag: string; className: string; scrollKey: string };
  top: number;
  left: number;
}

const stateMemory = new Map<string, Map<string, unknown>>();
const scrollMemory = new Map<string, Map<string, ScrollEntry>>();

export function recallScreenState<T>(screen: string, key: string): T | undefined {
  return stateMemory.get(screen)?.get(key) as T | undefined;
}

export function rememberScreenState(screen: string, key: string, value: unknown): void {
  let bucket = stateMemory.get(screen);
  if (!bucket) stateMemory.set(screen, (bucket = new Map()));
  bucket.set(key, value);
}

export function rememberScroll(screen: string, id: string, entry: ScrollEntry): void {
  let bucket = scrollMemory.get(screen);
  if (!bucket) scrollMemory.set(screen, (bucket = new Map()));
  if (entry.top === 0 && entry.left === 0) bucket.delete(id);
  else bucket.set(id, entry);
}

export function recallScroll(screen: string): ScrollEntry[] {
  return [...(scrollMemory.get(screen)?.values() ?? [])];
}

/** Esquece estado e rolagem de uma tela (entrada "para frente" começa do zero). */
export function forgetScreen(screen: string): void {
  stateMemory.delete(screen);
  scrollMemory.delete(screen);
}

export function forgetAllScreens(): void {
  stateMemory.clear();
  scrollMemory.clear();
}
