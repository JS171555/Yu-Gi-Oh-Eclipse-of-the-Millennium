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
