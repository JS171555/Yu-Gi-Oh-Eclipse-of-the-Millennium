import { describe, expect, it } from 'vitest';
import { computeStarBoost } from '../ui/starBoostFx';
import { db } from '../data';
import { createGame } from '../engine/gameEngine';

function scenario(attackerStar: string, defenderStar: string, defenderPosition: 'attack' | 'defense' = 'attack') {
  const ids = db.cards.filter((c) => c.kind === 'monster').slice(0, 2).map((c) => c.id);
  const created = createGame({ seed: 1, playerDeck: Array(40).fill(ids[0]), duelistId: 1 }) as unknown as { state?: unknown; game?: unknown };
  const game = structuredClone((created.state ?? created.game ?? created) as never) as never as Parameters<typeof computeStarBoost>[0] & { players: Record<'player' | 'opponent', { monsters: unknown[] }> };
  const mk = (cardId: number, star: string, position: string) => ({ uid: cardId, equipCardIds: [] as number[], cardId, position, faceDown: false, equipLevels: 0, curseLevels: 0, star, hasAttacked: false, isFusionResult: false });
  (game as unknown as { players: Record<string, { monsters: unknown[] }> }).players.player.monsters = [mk(ids[0], attackerStar, 'attack'), null, null, null, null];
  (game as unknown as { players: Record<string, { monsters: unknown[] }> }).players.opponent.monsters = [mk(ids[1], defenderStar, defenderPosition), null, null, null, null];
  (game as { terrain: null }).terrain = null;
  return game;
}

describe('bônus de Guardian Star animado', () => {
  it('atacante com vantagem ganha +500 de ATK', () => {
    const boost = computeStarBoost(scenario('Mars', 'Jupiter'), 'player', 0, 0);
    expect(boost).toMatchObject({ side: 'attacker', stat: 'ATK', star: 'Mars' });
    expect(boost!.to - boost!.from).toBe(500);
  });

  it('defensor com vantagem ganha +500 (DEF em modo de defesa, ATK em ataque)', () => {
    expect(computeStarBoost(scenario('Jupiter', 'Mars', 'defense'), 'player', 0, 0)).toMatchObject({ side: 'defender', stat: 'DEF' });
    expect(computeStarBoost(scenario('Jupiter', 'Mars', 'attack'), 'player', 0, 0)).toMatchObject({ side: 'defender', stat: 'ATK' });
  });

  it('sem vantagem, ataque direto ou alvo vazio: nenhuma animação', () => {
    expect(computeStarBoost(scenario('Sun', 'Mars'), 'player', 0, 0)).toBeNull();
    expect(computeStarBoost(scenario('Mars', 'Jupiter'), 'player', 0, 'direct')).toBeNull();
    expect(computeStarBoost(scenario('Mars', 'Jupiter'), 'player', 0, 3)).toBeNull();
  });
});

describe('bônus de Guardian Star no PvP online', () => {
  async function battle(defenderStar: string, faceDown: boolean) {
    const { createGame, applyAction } = await import('../engine/gameEngine');
    const { redactForSeat } = await import('../online/protocol');
    const { runEventFx } = await import('../ui/eventFx');
    const { useUiStore } = await import('../ui/uiStore');
    const { mon } = await import('./helpers');
    const monsters = db.cards.filter((c) => c.kind === 'monster' && c.atk >= 800 && c.atk <= 1500).slice(0, 2);
    const state = createGame({ seed: 4, playerDeck: db.starterDeck.cards, opponentDeck: db.starterDeck.cards, duelistId: 1 }).state;
    state.players.player.monsters[0] = mon(monsters[0]!.id, { star: 'Mars' } as never);
    state.players.opponent.monsters[0] = mon(monsters[1]!.id, { star: defenderStar, faceDown, position: 'defense' } as never);
    state.active = 'player'; state.turn = 2; state.phase = 'battle';
    const after = applyAction(state, { type: 'attack', attackerSlot: 0, target: 0 });
    return { state, after, redactForSeat, runEventFx, useUiStore };
  }

  it('cada assento calcula a vantagem sem lançar erro, mesmo com carta oculta (cardId 0)', async () => {
    const { state, after, redactForSeat, runEventFx, useUiStore } = await battle('Jupiter', true);
    for (const seat of ['player', 'opponent'] as const) {
      const prev = redactForSeat(state, seat);
      const next = redactForSeat(after.state, seat);
      const attacker = seat === 'player' ? 'player' : 'opponent';
      expect(() => computeStarBoost(prev, attacker, 0, 0)).not.toThrow();
      expect(() => runEventFx(after.events, next, prev)).not.toThrow();
    }
    useUiStore.getState().resetAll();
  });

  it('visão do defensor (assento do oponente) vê a vantagem do atacante; o atacante não vê a estrela oculta', async () => {
    const { state, redactForSeat } = await battle('Jupiter', true);
    const defenderView = redactForSeat(state, 'opponent');
    expect(computeStarBoost(defenderView, 'opponent', 0, 0)).toMatchObject({ side: 'attacker', star: 'Mars' });
    const attackerView = redactForSeat(state, 'player');
    expect(computeStarBoost(attackerView, 'player', 0, 0)).toBeNull();
  });
});
