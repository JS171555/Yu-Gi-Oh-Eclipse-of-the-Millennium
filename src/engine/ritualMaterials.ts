import type { MonsterInstance } from '../types/field';

/** Assigns each requirement, in order, to a distinct face-up monster slot. */
export function matchRitualMaterials(
  requiredMaterials: readonly number[],
  monsters: readonly (MonsterInstance | null)[],
): Array<MonsterInstance | null> {
  const usedSlots = new Set<number>();

  return requiredMaterials.map((materialId) => {
    const slot = monsters.findIndex(
      (monster, index) =>
        !usedSlots.has(index) && monster !== null && !monster.faceDown && monster.cardId === materialId,
    );

    if (slot < 0) return null;
    usedSlots.add(slot);
    return monsters[slot];
  });
}
