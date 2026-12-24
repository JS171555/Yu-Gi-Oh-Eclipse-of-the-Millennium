import cardsJson from './cards.json';
import fusionsJson from './fusions.json';
import equipsJson from './equips.json';
import ritualsJson from './rituals.json';
import duelistsJson from './duelists.json';
import decksJson from './decks.json';
import dropsJson from './drops.json';
import { EXPANSION_CARDS } from './expansionCards';
import type { Card, DeckPool, DropPoolKind, DuelistDropPools, DuelistInfo, RitualInfo } from '../types/card';

const cards = cardsJson as unknown as Card[];
const duelists = duelistsJson as DuelistInfo[];
const rituals = ritualsJson as unknown as RitualInfo[];
const equipTargets = equipsJson as unknown as Record<string, number[]>;
const pools = (decksJson as unknown as { pools: Record<string, [number, number][]> }).pools;
const starter = (decksJson as unknown as { starter: { name: string; cards: number[] } }).starter;
const dropPools = dropsJson as unknown as Record<string, DuelistDropPools>;

// O catálogo original (`cards`, 722) fica intacto; a expansão só entra na consulta por id.
const cardById = new Map<number, Card>([...cards, ...EXPANSION_CARDS].map((c) => [c.id, c]));
const fusionMap = new Map<number, number>(
  (fusionsJson as unknown as [number, number, number][]).map(([a, b, r]) => [a * 1024 + b, r]),
);
const equipSets = new Map<number, Set<number>>(
  Object.entries(equipTargets).map(([id, targets]) => [Number(id), new Set(targets)]),
);
const ritualById = new Map<number, RitualInfo>(rituals.map((r) => [r.id, r]));
const duelistById = new Map<number, DuelistInfo>(duelists.map((d) => [d.id, d]));

export const IONA_DUELIST_ID = 40;
export const ROYAL_GUARD_DUELIST_ID = 41;
export const DARTZ_DUELIST_ID = 42;

export const db = {
  cards,
  /** Cartas de expansão (ids 723+), fora do catálogo original. */
  expansionCards: EXPANSION_CARDS,
  duelists,
  rituals,
  starterDeck: { name: starter.name, cards: starter.cards as readonly number[] },

  getCard(id: number): Card {
    const c = cardById.get(id);
    if (!c) throw new Error(`Carta inexistente: ${id}`);
    return c;
  },

  /** Versão segura de getCard: devolve undefined para ids ocultos (0) ou desconhecidos. Use na interface. */
  findCard(id: number | null | undefined): Card | undefined {
    if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) return undefined;
    return cardById.get(id);
  },

  getDuelist(id: number): DuelistInfo {
    const d = duelistById.get(id);
    if (!d) throw new Error(`Duelista inexistente: ${id}`);
    return d;
  },

  /** Pool de deck do duelista (probabilidades somam 2048). */
  getDeckPool(duelistId: number): DeckPool {
    const p = pools[String(duelistId)];
    if (!p) throw new Error(`Duelista sem pool de deck: ${duelistId}`);
    return p;
  },

  /** Pool oficial de recompensa do duelista (S/A POW, B/C/D ou S/A TEC). */
  getDropPool(duelistId: number, kind: DropPoolKind): DeckPool {
    const p = dropPools[String(duelistId)]?.[kind];
    if (!p) throw new Error(`Duelista sem pool de drop ${kind}: ${duelistId}`);
    return p;
  },

  getDropPools(duelistId: number): DuelistDropPools {
    const p = dropPools[String(duelistId)];
    if (!p) throw new Error(`Duelista sem pools de drop: ${duelistId}`);
    return p;
  },

  /** Resultado de fundir a com b nesta ordem (sem tentar a ordem inversa). */
  fusionExact(a: number, b: number): number | null {
    return fusionMap.get(a * 1024 + b) ?? null;
  },

  /** `monsterId` aceita o equip `equipId`? */
  canEquip(monsterId: number, equipId: number): boolean {
    return equipSets.get(equipId)?.has(monsterId) ?? false;
  },

  getRitual(ritualCardId: number): RitualInfo | null {
    return ritualById.get(ritualCardId) ?? null;
  },
};
