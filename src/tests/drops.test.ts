import { describe, expect, it } from 'vitest';
import { db } from '../data';
import { drawDropCard, dropTableCardIds, rollVictoryDrop } from '../engine/drops';
import { calculateDuelRank, rankFromScore } from '../engine/duelRank';
import { applyAction } from '../engine/gameEngine';
import { createRng } from '../utils/random';
import { asActive, baseGame, idOf, mon, setup } from './helpers';

const DROP_POOLS = ['SAPow', 'BCD', 'SATec'] as const;

describe('tabela oficial de drops', () => {
  it('cada duelista tem os três pools oficiais somando 2048', () => {
    for (const duelist of db.duelists) {
      for (const kind of DROP_POOLS) {
        const pool = db.getDropPool(duelist.id, kind);
        expect(pool.length).toBeGreaterThan(0);
        expect(pool.reduce((sum, [, probability]) => sum + probability, 0)).toBe(2048);
        for (const [cardId, probability] of pool) {
          expect(probability).toBeGreaterThan(0);
          expect(() => db.getCard(cardId)).not.toThrow();
        }
      }
    }
  });

  it('usa exatamente as cartas documentadas de Simon Muran', () => {
    const pools = db.getDropPools(1);
    const saPow = new Set(pools.SAPow.map(([id]) => id));
    const bcd = new Set(pools.BCD.map(([id]) => id));
    const saTec = new Set(pools.SATec.map(([id]) => id));

    // Amostras da tabela oficial (Yugipedia/guia de drop rates).
    for (const id of [2, 9, 10, 16, 19, 333, 381, 635]) expect(saPow.has(id)).toBe(true);
    for (const id of [9, 16, 24, 301, 677, 681, 690]) expect(bcd.has(id)).toBe(true);
    for (const id of [313, 314, 336, 349, 676, 682, 690]) expect(saTec.has(id)).toBe(true);

    // Cartas fora da tabela de Simon não podem aparecer em nenhum pool.
    for (const id of [1, 3, 4, 5, 6, 7, 8]) {
      expect(saPow.has(id)).toBe(false);
      expect(bcd.has(id)).toBe(false);
      expect(saTec.has(id)).toBe(false);
    }

    expect(db.getCard(635).name).toBe("Queen's Double");
    expect(db.getCard(677).name).toBe('Hamburger Recipe');
  });

  it('o sorteio nunca devolve carta fora do pool escolhido', () => {
    const allowed = new Set(dropTableCardIds(1));
    for (const kind of DROP_POOLS) {
      const pool = new Set(db.getDropPool(1, kind).map(([id]) => id));
      for (let seed = 1; seed <= 500; seed++) {
        const id = drawDropCard(1, kind, createRng(seed));
        expect(pool.has(id)).toBe(true);
        expect(allowed.has(id)).toBe(true);
      }
    }
  });
});

describe('rank POW/TEC de Forbidden Memories', () => {
  it('mapeia a pontuação para as dez faixas oficiais', () => {
    expect(rankFromScore(95)).toEqual({ skill: 'POW', grade: 'S', pool: 'SAPow' });
    expect(rankFromScore(85)).toEqual({ skill: 'POW', grade: 'A', pool: 'SAPow' });
    expect(rankFromScore(75)).toEqual({ skill: 'POW', grade: 'B', pool: 'BCD' });
    expect(rankFromScore(65)).toEqual({ skill: 'POW', grade: 'C', pool: 'BCD' });
    expect(rankFromScore(55)).toEqual({ skill: 'POW', grade: 'D', pool: 'BCD' });
    expect(rankFromScore(45)).toEqual({ skill: 'TEC', grade: 'D', pool: 'BCD' });
    expect(rankFromScore(35)).toEqual({ skill: 'TEC', grade: 'C', pool: 'BCD' });
    expect(rankFromScore(25)).toEqual({ skill: 'TEC', grade: 'B', pool: 'BCD' });
    expect(rankFromScore(15)).toEqual({ skill: 'TEC', grade: 'A', pool: 'SATec' });
    expect(rankFromScore(5)).toEqual({ skill: 'TEC', grade: 'S', pool: 'SATec' });
  });

  it('calcula 101 pontos numa vitória rápida, intacta e sem combinações', () => {
    const state = baseGame();
    state.winReason = 'life-points';
    const rank = calculateDuelRank(state);
    expect(state.stats.player.turns).toBe(1);
    expect(state.players.player.deck).toHaveLength(35);
    expect(rank.score).toBe(101);
    expect(rank).toMatchObject({ skill: 'POW', grade: 'S', pool: 'SAPow' });
  });

  it('vitória por deck-out recebe o pool S/A TEC quando o score fica abaixo de 10', () => {
    const state = baseGame();
    state.winReason = 'deck-out';
    state.stats.player = {
      turns: 35,
      fusions: 20,
      effectiveAttacks: 25,
      defensiveWins: 20,
      faceDownPlays: 35,
      equipMagics: 20,
      pureMagics: 12,
      trapsTriggered: 8,
    };
    state.players.player.lp = 50;
    state.players.player.deck = [];
    const rank = calculateDuelRank(state);
    expect(rank.score).toBe(0);
    expect(rank).toMatchObject({ skill: 'TEC', grade: 'S', pool: 'SATec' });
  });

  it('rollVictoryDrop escolhe a carta no pool do rank calculado', () => {
    const state = baseGame();
    state.winReason = 'life-points';
    const drop = rollVictoryDrop(state, 7);
    const pool = new Set(db.getDropPool(1, drop.rank.pool).map(([id]) => id));
    expect(pool.has(drop.cardId)).toBe(true);
  });
});

describe('estatísticas usadas pelo rank', () => {
  it('conta jogadas viradas para baixo e magias puras', () => {
    const dragon = idOf('Petit Dragon');
    const sparks = idOf('Sparks');
    const s = setup(baseGame(), 'player', { hand: [dragon, 4, 5, 6, 7] });
    const facedown = applyAction(s, {
      type: 'play',
      handIndices: [0],
      placement: { position: 'defense', faceDown: true },
    });
    expect(facedown.state.stats.player.faceDownPlays).toBe(1);

    const s2 = setup(baseGame(), 'player', { hand: [sparks, 4, 5, 6, 7] });
    const magic = applyAction(s2, { type: 'play', handIndices: [0] });
    expect(magic.state.stats.player.pureMagics).toBe(1);
  });

  it('conta fusões, ataques eficazes e vitórias defensivas', () => {
    const elf = idOf('Mystical Elf');
    const leg = idOf('Right Leg of the Forbidden One');
    const s = setup(baseGame(), 'player', { hand: [elf, leg, 4, 5, 6] });
    const fused = applyAction(s, { type: 'play', handIndices: [0, 1] });
    expect(fused.state.stats.player.fusions).toBe(1);

    const bewd = idOf('Blue-eyes White Dragon');
    const petit = idOf('Petit Dragon');
    const attackState = setup(
      setup(baseGame(), 'player', { monsters: [mon(bewd, { star: 'Sun' })] }),
      'opponent',
      { monsters: [mon(petit, { star: 'Mars' })] },
    );
    asActive(attackState, 'player');
    attackState.turn = 3;
    const attacked = applyAction(attackState, { type: 'attack', attackerSlot: 0, target: 0 });
    expect(attacked.state.stats.player.effectiveAttacks).toBe(1);

    const defenseState = setup(
      setup(baseGame(), 'player', { monsters: [mon(elf, { position: 'defense', star: 'Sun' })] }),
      'opponent',
      { monsters: [mon(petit, { star: 'Mars' })] },
    );
    asActive(defenseState, 'opponent');
    defenseState.turn = 4;
    const defended = applyAction(defenseState, { type: 'attack', attackerSlot: 0, target: 0 });
    expect(defended.state.stats.player.defensiveWins).toBe(1);
  });

  it('conta um turno no início de cada turno', () => {
    const s = baseGame();
    expect(s.stats.player.turns).toBe(1);
    const opponentTurn = applyAction(s, { type: 'endTurn' });
    expect(opponentTurn.state.stats.opponent.turns).toBe(1);
    const playerTurn = applyAction(opponentTurn.state, { type: 'endTurn' });
    expect(playerTurn.state.stats.player.turns).toBe(2);
  });
});
