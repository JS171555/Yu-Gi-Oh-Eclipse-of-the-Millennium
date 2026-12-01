import { db } from '../data';
import type { FusionStepLog } from '../types/game';

/**
 * Fusão entre duas cartas, como em FMDB.fuse do original: tenta (a, b) e depois
 * (b, a). Sem fusão válida, o material anterior é descartado e a última carta
 * permanece como atual da cadeia para ser mantida pela camada de jogada.
 */
export function fuseOrNull(a: number, b: number): number | null {
  return db.fusionExact(a, b) ?? db.fusionExact(b, a);
}

/** Elemento de uma cadeia: um monstro (com níveis acumulados) ou um equip pendente. */
export interface ChainMonster {
  cardId: number;
  equipLevels: number;
  equipCardIds: number[];
  curseLevels: number;
}

export interface ChainResult {
  /** Monstro final da cadeia (null se a cadeia termina sem monstro). */
  monster: ChainMonster | null;
  /** Se a cadeia terminou em carta não-monstro (inválida para ser jogada como monstro). */
  trailingCardId: number | null;
  steps: FusionStepLog[];
  /** Cartas consumidas e descartadas (vão ao cemitério), em ordem. */
  discarded: number[];
}

const isMonster = (id: number) => db.getCard(id).kind === 'monster';
const isEquip = (id: number) => db.getCard(id).kind === 'equip';

/**
 * Resolve uma cadeia de combinação na ordem dada (regras da Yugipedia):
 *  - monstro + monstro com fusão válida → o resultado (níveis de equip são perdidos);
 *  - monstro + equip válido → o monstro ganha níveis (em qualquer ordem);
 *  - dois monstros sem fusão válida → o anterior é descartado; o último permanece;
 *  - combinação inválida de monstro + equipamento → o monstro permanece, o equipamento é descartado;
 *  - demais combinações inválidas → a primeira carta é descartada, a segunda permanece.
 *
 * `start` permite iniciar com um monstro que já está no campo.
 */
export function resolveChain(
  cardIds: readonly number[],
  equipLevelOf: (equipId: number) => number,
  start?: ChainMonster,
): ChainResult {
  const steps: FusionStepLog[] = [];
  const discarded: number[] = [];
  let monster: ChainMonster | null = start ? { ...start, equipCardIds: [...start.equipCardIds] } : null;
  let trailing: number | null = null;

  const fresh = (id: number): ChainMonster => ({ cardId: id, equipLevels: 0, equipCardIds: [], curseLevels: 0 });

  for (const id of cardIds) {
    if (monster === null && trailing === null) {
      if (isMonster(id)) monster = fresh(id);
      else trailing = id;
      continue;
    }
    if (monster !== null) {
      if (isMonster(id)) {
        const fused = fuseOrNull(monster.cardId, id);
        if (fused !== null) {
          steps.push({ inputs: [monster.cardId, id], output: fused, kind: 'fusion' });
          monster = fresh(fused);
        } else {
          steps.push({ inputs: [monster.cardId, id], output: id, kind: 'none' });
          discarded.push(monster.cardId, ...monster.equipCardIds);
          monster = fresh(id);
        }
      } else if (isEquip(id) && db.canEquip(monster.cardId, id)) {
        steps.push({ inputs: [monster.cardId, id], output: monster.cardId, kind: 'equip' });
        monster = {
          ...monster,
          equipLevels: monster.equipLevels + equipLevelOf(id),
          equipCardIds: [...monster.equipCardIds, id],
        };
      } else {
        // Combinação inválida com um monstro: o monstro permanece, a outra carta é descartada.
        steps.push({ inputs: [monster.cardId, id], output: monster.cardId, kind: 'none' });
        discarded.push(id);
      }
      continue;
    }
    // trailing (carta não-monstro) + próxima
    if (isMonster(id)) {
      if (trailing !== null && isEquip(trailing) && db.canEquip(id, trailing)) {
        steps.push({ inputs: [trailing, id], output: id, kind: 'equip' });
        monster = { ...fresh(id), equipLevels: equipLevelOf(trailing), equipCardIds: [trailing] };
      } else {
        steps.push({ inputs: [trailing as number, id], output: id, kind: 'none' });
        discarded.push(trailing as number);
        monster = fresh(id);
      }
      trailing = null;
    } else {
      steps.push({ inputs: [trailing as number, id], output: id, kind: 'none' });
      discarded.push(trailing as number);
      trailing = id;
    }
  }
  return { monster, trailingCardId: trailing, steps, discarded };
}
