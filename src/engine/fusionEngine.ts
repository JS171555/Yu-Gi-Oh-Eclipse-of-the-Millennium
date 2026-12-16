import { db } from '../data';
import { isSupported } from './cardEffects';
import type { FusionStepLog } from '../types/game';

/** Fusão entre duas cartas; a ordem importa entre pares da cadeia, não na busca do par. */
export function fuseOrNull(a: number, b: number): number | null {
  return db.fusionExact(a, b) ?? db.fusionExact(b, a);
}

/** Elemento de uma cadeia: um monstro (com níveis acumulados) ou carta não-monstro pendente. */
export interface ChainMonster {
  cardId: number;
  equipLevels: number;
  equipCardIds: number[];
  curseLevels: number;
  isFusionResult?: boolean;
}

export interface ChainResult {
  /** Monstro final da cadeia (null se a cadeia termina sem monstro). */
  monster: ChainMonster | null;
  /** Carta não-monstro final da cadeia. */
  trailingCardId: number | null;
  steps: FusionStepLog[];
  /** Cartas descartadas pela resolução dos pares, em ordem. */
  discarded: number[];
  /** Índices dos materiais originais da mão descartados; -1 representa o monstro inicial do campo. */
  discardedInputIndices: number[];
}

const isMonster = (id: number) => db.getCard(id).kind === 'monster';
const isEquip = (id: number) => db.getCard(id).kind === 'equip';

function supportedFusion(a: number, b: number): number | null {
  const result = fuseOrNull(a, b);
  return result !== null && isSupported(db.getCard(result)) ? result : null;
}

/**
 * Resolve cada par da cadeia na ordem selecionada.
 * Uma fusão válida substitui o par pelo resultado. Um equipamento compatível
 * fortalece o monstro. Se o par falha e contém exatamente um monstro, o monstro
 * permanece; nos demais casos, a primeira carta é descartada.
 *
 * `start` permite iniciar com um monstro que já está no campo.
 */
export function resolveChain(
  cardIds: readonly number[],
  equipLevelOf: (equipId: number) => number,
  start?: ChainMonster,
  reverseEquip?: (equipId: number) => boolean,
): ChainResult {
  const steps: FusionStepLog[] = [];
  const discarded: number[] = [];
  const discardedInputIndices: number[] = [];
  let monster: ChainMonster | null = start ? { ...start, equipCardIds: [...start.equipCardIds] } : null;
  let monsterSources: number[] = start ? [-1] : [];
  let trailing: number | null = null;
  let trailingSources: number[] = [];

  const fresh = (id: number): ChainMonster => ({ cardId: id, equipLevels: 0, equipCardIds: [], curseLevels: 0, isFusionResult: false });
  const discardSources = (ids: readonly number[], sources: readonly number[]) => {
    discarded.push(...ids);
    discardedInputIndices.push(...sources);
  };
  const setFusionResult = (id: number, sources: readonly number[]): void => {
    if (isMonster(id)) {
      monster = { ...fresh(id), isFusionResult: true };
      monsterSources = [...sources];
      trailing = null;
      trailingSources = [];
    } else {
      monster = null;
      monsterSources = [];
      trailing = id;
      trailingSources = [...sources];
    }
  };

  for (const [inputIndex, id] of cardIds.entries()) {
    if (monster === null && trailing === null) {
      if (isMonster(id)) {
        monster = fresh(id);
        monsterSources = [inputIndex];
      } else {
        trailing = id;
        trailingSources = [inputIndex];
      }
      continue;
    }

    if (monster !== null) {
      const fused = supportedFusion(monster.cardId, id);
      if (fused !== null) {
        steps.push({ inputs: [monster.cardId, id], output: fused, kind: 'fusion' });
        setFusionResult(fused, [...monsterSources, inputIndex]);
      } else if (isMonster(id)) {
        steps.push({ inputs: [monster.cardId, id], output: id, kind: 'none' });
        discardSources([monster.cardId, ...monster.equipCardIds], monsterSources);
        monster = fresh(id);
        monsterSources = [inputIndex];
      } else if (isEquip(id) && db.canEquip(monster.cardId, id)) {
        steps.push({ inputs: [monster.cardId, id], output: monster.cardId, kind: 'equip' });
        const levels = equipLevelOf(id);
        const reversed = reverseEquip?.(id) ?? false;
        monster = reversed
          ? { ...monster, equipLevels: monster.equipLevels - levels, equipCardIds: [...monster.equipCardIds, id] }
          : { ...monster, equipLevels: monster.equipLevels + levels, equipCardIds: [...monster.equipCardIds, id] };
        monsterSources = [...monsterSources, inputIndex];
      } else {
        // Com exatamente um monstro, ele é preservado e a carta não-monstro é descartada.
        steps.push({ inputs: [monster.cardId, id], output: monster.cardId, kind: 'none' });
        discardSources([id], [inputIndex]);
      }
      continue;
    }

    const previous = trailing as number;
    const fused = supportedFusion(previous, id);
    if (fused !== null) {
      steps.push({ inputs: [previous, id], output: fused, kind: 'fusion' });
      setFusionResult(fused, [...trailingSources, inputIndex]);
    } else if (isMonster(id)) {
      if (isEquip(previous) && db.canEquip(id, previous)) {
        steps.push({ inputs: [previous, id], output: id, kind: 'equip' });
        const levels = equipLevelOf(previous);
        const reversed = reverseEquip?.(previous) ?? false;
        monster = {
          ...fresh(id),
          equipLevels: reversed ? -levels : levels,
          equipCardIds: [previous],
        };
        monsterSources = [...trailingSources, inputIndex];
        trailing = null;
        trailingSources = [];
      } else {
        // Há exatamente um monstro: mantém-se o monstro, mesmo sendo a segunda carta.
        steps.push({ inputs: [previous, id], output: id, kind: 'none' });
        discardSources([previous], trailingSources);
        monster = fresh(id);
        monsterSources = [inputIndex];
        trailing = null;
        trailingSources = [];
      }
    } else {
      // Sem monstro no par, a primeira carta é descartada e a segunda continua a cadeia.
      steps.push({ inputs: [previous, id], output: id, kind: 'none' });
      discardSources([previous], trailingSources);
      trailing = id;
      trailingSources = [inputIndex];
    }
  }

  return { monster, trailingCardId: trailing, steps, discarded, discardedInputIndices };
}
