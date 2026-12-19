import { describe, expect, it } from 'vitest';
import { db } from '../data';
import { applyAction } from '../engine/gameEngine';
import { attackCanceledByTrap, fakeTrapActivation } from '../ui/trapFx';
import { asActive, baseGame, mon, setup } from './helpers';

const MONSTER_ID = db.cards.find((card) => card.stars && card.stars.length > 0)!.id;
const FAKE_TRAP_ID = 690;
const DESTROY_TRAP_ID = 682;

function directAttackInto(trapId: number) {
  const state = asActive(setup(baseGame(), 'opponent', { monsters: [mon(MONSTER_ID)] }), 'opponent');
  state.players.player.spells[0] = { uid: 9100, cardId: trapId, faceDown: true, turnsLeft: null };
  return applyAction(state, { type: 'attack', attackerSlot: 0, target: 'direct' });
}

describe('Fake Trap: evento do motor', () => {
  it('publica o evento da armadilha com dono, espaço e carta quando cancela o ataque', () => {
    const { events } = directAttackInto(FAKE_TRAP_ID);
    expect(events.find((event) => event.type === 'trap')).toEqual({ type: 'trap', player: 'player', slot: 0, cardId: FAKE_TRAP_ID, effect: 'cancel-attack' });
    expect(events.findIndex((event) => event.type === 'attack')).toBeLessThan(events.findIndex((event) => event.type === 'trap'));
    expect(attackCanceledByTrap(events)).toBe(true);
    expect(fakeTrapActivation(events)).toMatchObject({ player: 'player', cardId: FAKE_TRAP_ID });
  });

  it('não publica o evento para as demais armadilhas de ataque', () => {
    const { events } = directAttackInto(DESTROY_TRAP_ID);
    expect(events.some((event) => event.type === 'trap')).toBe(false);
    expect(attackCanceledByTrap(events)).toBe(false);
    expect(fakeTrapActivation(events)).toBeNull();
  });
});
