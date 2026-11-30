import { describe, expect, it } from 'vitest';
import { attackBlockReason, attackTargets, playBlockReason, positionBlockReason, previewBattle } from '../engine/queries';
import { asActive, baseGame, idOf, mon, setup } from './helpers';

const bewd = idOf('Blue-eyes White Dragon');
const elf = idOf('Mystical Elf');

describe('consultas para a interface', () => {
  it('alvos: monstros do adversário ou ataque direto se o campo está vazio', () => {
    const s = asActive(baseGame(), 'player');
    expect(attackTargets(s, 'player')).toEqual(['direct']);
    setup(s, 'opponent', { monsters: [null, mon(elf), null, mon(elf)] });
    expect(attackTargets(s, 'player')).toEqual([1, 3]);
  });

  it('motivo de bloqueio de ataque: turno 1, já atacou, e liberado', () => {
    const s = setup(baseGame(), 'player', { monsters: [mon(bewd)] });
    expect(attackBlockReason(s, 'player', 0)).not.toBeNull(); // turno 1
    asActive(s, 'player');
    expect(attackBlockReason(s, 'player', 0)).toBeNull();
    s.players.player.monsters[0]!.hasAttacked = true;
    expect(attackBlockReason(s, 'player', 0)).not.toBeNull();
    expect(attackBlockReason(s, 'player', 3)).not.toBeNull(); // slot vazio
  });

  it('bloqueio de jogada: já jogou / turno do adversário', () => {
    const s = baseGame();
    expect(playBlockReason(s, 'player')).toBeNull();
    expect(playBlockReason(s, 'opponent')).not.toBeNull();
    s.hasPlayed = true;
    expect(playBlockReason(s, 'player')).not.toBeNull();
  });

  it('bloqueio de posição respeita monstro que já atacou', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(bewd)] }), 'player');
    expect(positionBlockReason(s, 'player', 0)).toBeNull();
    s.players.player.monsters[0]!.hasAttacked = true;
    expect(positionBlockReason(s, 'player', 0)).not.toBeNull();
  });

  it('previsão de batalha existe para alvos visíveis e não revela monstros virados para baixo', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(bewd)] }), 'player');
    setup(s, 'opponent', { monsters: [mon(elf), mon(elf, { faceDown: true, position: 'defense' })] });
    expect(previewBattle(s, 'player', 0, 0)?.defenderDestroyed).toBe(true);
    expect(previewBattle(s, 'player', 0, 1)).toBeNull();
  });
});
