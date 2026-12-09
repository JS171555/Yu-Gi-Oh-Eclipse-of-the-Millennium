import { describe, expect, it } from 'vitest';
import type { MonsterInstance } from '../types/field';
import { matchRitualMaterials } from '../engine/ritualMaterials';

function monster(cardId: number, faceDown = false, uid = cardId): MonsterInstance {
  return {
    uid,
    cardId,
    faceDown,
    position: faceDown ? 'defense' : 'attack',
    star: 'Sun',
    equipLevels: 0,
    equipCardIds: [],
    curseLevels: 0,
    hasAttacked: false,
  };
}

describe('matchRitualMaterials', () => {
  it('matches normal unique materials in requirement order', () => {
    const first = monster(1, false, 10);
    const second = monster(2, false, 20);

    expect(matchRitualMaterials([1, 2], [second, first])).toEqual([first, second]);
  });

  it('uses three distinct copies for three repeated requirements', () => {
    const copies = [monster(1, false, 11), monster(1, false, 12), monster(1, false, 13)];

    expect(matchRitualMaterials([1, 1, 1], copies)).toEqual(copies);
  });

  it('leaves repeated requirements unmatched when copies are insufficient or facedown', () => {
    const faceUp = monster(1, false, 11);
    const faceDown = monster(1, true, 12);

    expect(matchRitualMaterials([1, 1, 1], [faceUp, faceDown])).toEqual([faceUp, null, null]);
  });
});
