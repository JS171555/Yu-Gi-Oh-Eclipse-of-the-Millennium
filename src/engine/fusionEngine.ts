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
}

export interface ChainResult {
  /** Monstro final da cadeia (null se a cadeia termina sem monstro). */
  monster: ChainMonster | null;
  /** Carta não-monstro final da cadeia. */
  trailingCardId: number | null;
  steps: FusionStepLog[];
  /** Cartas descartadas pela resolução dos pares, em ordem. */
  discarded: number[];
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
 * permanece; nos demais casos, a primeira carta do par é descartada.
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
  const setFusionResult = (id: number): void => {
    if (isMonster(id)) {
      monster = fresh(id);
      trailing = null;
    } else {
      monster = null;
      trailing = id;
    }
  };

  for (const id of cardIds) {
    if (monster === null && trailing === null) {
      if (isMonster(id)) monster = fresh(id);
      else trailing = id;
      continue;
    }

    if (monster !== null) {
      const fused = supportedFusion(monster.cardId, id);
      if (fused !== null) {
        steps.push({ inputs: [monster.cardId, id], output: fused, kind: 'fusion' });
        setFusionResult(fused);
      } else if (isMonster(id)) {
        steps.push({ inputs: [monster.cardId, id], output: id, kind: 'none' });
        discarded.push(monster.cardId, ...monster.equipCardIds);
        monster = fresh(id);
      } else if (isEquip(id) && db.canEquip(monster.cardId, id)) {
        steps.push({ inputs: [monster.cardId, id], output: monster.cardId, kind: 'equip' });
        monster = {
          ...monster,
          equipLevels: monster.equipLevels + equipLevelOf(id),
          equipCardIds: [...monster.equipCardIds, id],
        };
      } else {
        // Com exatamente um monstro, ele é preservado e a carta não-monstro é descartada.
        steps.push({ inputs: [monster.cardId, id], output: monster.cardId, kind: 'none' });
        discarded.push(id);
      }
      continue;
    }

    const previous = trailing as number;
    const fused = supportedFusion(previous, id);
    if (fused !== null) {
      steps.push({ inputs: [previous, id], output: fused, kind: 'fusion' });
      setFusionResult(fused);
    } else if (isMonster(id)) {
      if (isEquip(previous) && db.canEquip(id, previous)) {
        steps.push({ inputs: [previous, id], output: id, kind: 'equip' });
        monster = { ...fresh(id), equipLevels: equipLevelOf(previous), equipCardIds: [previous] };
        trailing = null;
      } else {
        // Há exatamente um monstro: mantém-se o monstro, mesmo sendo a segunda carta.
        steps.push({ inputs: [previous, id], output: id, kind: 'none' });
        discarded.push(previous);
        monster = fresh(id);
        trailing = null;
      }
    } else {
      // Sem monstro no par, a primeira carta é descartada e a segunda continua a cadeia.
      steps.push({ inputs: [previous, id], output: id, kind: 'none' });
      discarded.push(previous);
      trailing = id;
    }
  }

  return { monster, trailingCardId: trailing, steps, discarded };
}
