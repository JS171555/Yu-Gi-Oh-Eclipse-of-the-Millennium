import { describe, expect, it } from 'vitest';
import { db } from '../data';
import { applyAction, createGame, previewChain } from '../engine/gameEngine';
import { EXODIA_PIECES } from '../engine/cardEffects';
import { asActive, baseGame, idOf, mon, setup } from './helpers';

const bewd = idOf('Blue-eyes White Dragon');
const petit = idOf('Petit Dragon');
const elf = idOf('Mystical Elf');

describe('início da partida', () => {
  it('decks de 40, mãos de 5, 8000 LP, jogador começa no turno 1', () => {
    const { state } = createGame({ seed: 7, playerDeck: db.starterDeck.cards, duelistId: 1 });
    const { player, opponent } = state.players;
    expect(player.hand).toHaveLength(5);
    expect(opponent.hand).toHaveLength(5);
    expect(player.deck.length + player.hand.length).toBe(40);
    expect(opponent.deck.length + opponent.hand.length).toBe(40);
    expect(player.lp).toBe(8000);
    expect(opponent.lp).toBe(8000);
    expect(opponent.name).toBe('Simon Muran');
    expect(state.active).toBe('player');
    expect(state.turn).toBe(1);
    expect(player.monsters).toHaveLength(5);
    expect(player.spells).toHaveLength(5);
  });

  it('mesma semente → mesma partida; sementes diferentes → decks diferentes', () => {
    const a = createGame({ seed: 99, playerDeck: db.starterDeck.cards, duelistId: 1 }).state;
    const b = createGame({ seed: 99, playerDeck: db.starterDeck.cards, duelistId: 1 }).state;
    const c = createGame({ seed: 100, playerDeck: db.starterDeck.cards, duelistId: 1 }).state;
    expect(a).toEqual(b);
    expect(a.players.opponent.deck).not.toEqual(c.players.opponent.deck);
  });

  it('o deck do oponente só contém cartas do pool de Simon Muran', () => {
    const pool = new Set(db.getDeckPool(1).map(([id]) => id));
    const { state } = createGame({ seed: 5, playerDeck: db.starterDeck.cards, duelistId: 1 });
    for (const id of [...state.players.opponent.deck, ...state.players.opponent.hand]) expect(pool.has(id)).toBe(true);
  });
});

describe('turnos', () => {
  it('encerrar turno passa a vez, compra até 5 cartas e libera os monstros para atacar', () => {
    const s = setup(baseGame(), 'player', { hand: [4, 5, 6, 7, 8] });
    const played = applyAction(s, { type: 'play', handIndices: [0] }).state;
    expect(played.players.player.hand).toHaveLength(4);
    const next = applyAction(played, { type: 'endTurn' }).state;
    expect(next.active).toBe('opponent');
    expect(next.turn).toBe(2);
    expect(next.hasPlayed).toBe(false);
    const back = applyAction(next, { type: 'endTurn' }).state;
    expect(back.active).toBe('player');
    expect(back.players.player.hand).toHaveLength(5);
    expect(back.players.player.deck.length + back.players.player.hand.length + back.players.player.graveyard.length + 1).toBe(40);
  });

  it('perde quem precisa comprar com o deck vazio', () => {
    const s = baseGame();
    s.players.opponent.deck = [];
    s.players.opponent.hand = s.players.opponent.hand.slice(0, 4);
    const r = applyAction(s, { type: 'endTurn' });
    expect(r.state.winner).toBe('player');
    expect(r.state.winReason).toBe('deck-out');
  });

  it('não perde com deck vazio se a mão já está completa', () => {
    const s = baseGame();
    s.players.opponent.deck = [];
    const r = applyAction(s, { type: 'endTurn' });
    expect(r.state.winner).toBeNull();
  });

  it('as cinco peças de Exodia na mão vencem a partida', () => {
    const s = baseGame();
    s.players.opponent.hand = [...EXODIA_PIECES];
    const r = applyAction(s, { type: 'endTurn' });
    expect(r.state.winner).toBe('opponent');
    expect(r.state.winReason).toBe('exodia');
  });

  it('quatro peças de Exodia não vencem', () => {
    const s = baseGame();
    s.players.opponent.hand = EXODIA_PIECES.slice(0, 4).concat(4);
    expect(applyAction(s, { type: 'endTurn' }).state.winner).toBeNull();
  });
});

describe('mágicas', () => {
  const play = (hand: number[], extra: (s: ReturnType<typeof baseGame>) => void = () => {}) => {
    const s = setup(baseGame(), 'player', { hand: [...hand, 4, 5, 6].slice(0, 5) });
    extra(s);
    return applyAction(s, { type: 'play', handIndices: [0] }).state;
  };

  it('Sparks/Hinotama causam dano fixo ao oponente', () => {
    expect(play([idOf('Sparks')]).players.opponent.lp).toBe(8000 - 50);
    expect(play([idOf('Hinotama')]).players.opponent.lp).toBe(8000 - 100);
    expect(play([idOf('Ookazi')]).players.opponent.lp).toBe(8000 - 500);
  });

  it('cura soma LP ao jogador', () => {
    const s = play([idOf('Red Medicine')], (st) => (st.players.player.lp = 5000));
    expect(s.players.player.lp).toBe(5500);
  });

  it('Raigeki destrói só os monstros do oponente', () => {
    const s = play([idOf('Raigeki')], (st) => {
      setup(st, 'player', { monsters: [mon(bewd)] });
      setup(st, 'opponent', { monsters: [mon(petit), mon(elf, { faceDown: true, position: 'defense' })] });
    });
    expect(s.players.opponent.monsters.every((m) => m === null)).toBe(true);
    expect(s.players.player.monsters[0]).not.toBeNull();
    expect(s.players.opponent.graveyard).toContain(petit);
  });

  it('Dark Hole destrói monstros dos dois lados', () => {
    const s = play([idOf('Dark Hole')], (st) => {
      setup(st, 'player', { monsters: [mon(bewd)] });
      setup(st, 'opponent', { monsters: [mon(petit)] });
    });
    expect(s.players.player.monsters.every((m) => m === null)).toBe(true);
    expect(s.players.opponent.monsters.every((m) => m === null)).toBe(true);
  });

  it('Dragon Capture Jar destrói apenas Dragões do oponente', () => {
    const s = play([idOf('Dragon Capture Jar')], (st) => {
      setup(st, 'opponent', { monsters: [mon(petit), mon(elf)] });
    });
    expect(s.players.opponent.monsters[0]).toBeNull();
    expect(s.players.opponent.monsters[1]?.cardId).toBe(elf);
  });

  it('terreno altera ATK/DEF e é substituído pelo próximo', () => {
    const s = play([idOf('Mountain')]);
    expect(s.terrain).toBe('mountain');
    const s2 = applyAction(applyAction(s, { type: 'endTurn' }).state, { type: 'endTurn' }).state;
    setup(s2, 'player', { hand: [idOf('Umi'), 4, 5, 6, 7] });
    expect(applyAction(s2, { type: 'play', handIndices: [0] }).state.terrain).toBe('umi');
  });

  it('Shadow Spell reduz 2 níveis e Cursebreaker os remove', () => {
    const shadow = play([idOf('Shadow Spell')], (st) => setup(st, 'opponent', { monsters: [mon(bewd)] }));
    expect(shadow.players.opponent.monsters[0]?.curseLevels).toBe(2);
    shadow.players.player.hand = [idOf('Cursebreaker'), 4, 5, 6, 7];
    shadow.hasPlayed = false;
    const after = applyAction(shadow, { type: 'play', handIndices: [0] }).state;
    expect(after.players.opponent.monsters[0]?.curseLevels).toBe(0);
  });

  it('Swords of Revealing Light revela monstros, bloqueia ataques por 3 turnos do adversário e expira', () => {
    let s = play([idOf('Swords of Revealing Light')], (st) =>
      setup(st, 'opponent', { monsters: [mon(elf, { faceDown: true, position: 'defense' })] }),
    );
    expect(s.players.opponent.monsters[0]?.faceDown).toBe(false);
    expect(s.players.player.spells.some((x) => x?.cardId === 348)).toBe(true);
    setup(s, 'opponent', { monsters: [mon(bewd)] });
    let blockedTurns = 0;
    for (let i = 0; i < 3; i++) {
      s = applyAction(s, { type: 'endTurn' }).state; // vez do oponente
      s.players.player.monsters.fill(null);
      expect(() => applyAction(s, { type: 'attack', attackerSlot: 0, target: 'direct' })).toThrow();
      blockedTurns++;
      s = applyAction(s, { type: 'endTurn' }).state; // volta ao jogador
    }
    expect(blockedTurns).toBe(3);
    expect(s.players.player.spells.every((x) => x === null)).toBe(true);
    s = applyAction(s, { type: 'endTurn' }).state;
    expect(() => applyAction(s, { type: 'attack', attackerSlot: 0, target: 'direct' })).not.toThrow();
  });

  it('Harpie\'s Feather Duster destrói as mágicas do oponente', () => {
    const s = play([idOf("Harpie's Feather Duster")], (st) => {
      st.players.opponent.spells[0] = { uid: 1, cardId: 337, faceDown: true, turnsLeft: null };
    });
    expect(s.players.opponent.spells[0]).toBeNull();
  });

  it('Stop Defense força defensores para o ataque', () => {
    const s = play([idOf('Stop Defense')], (st) =>
      setup(st, 'opponent', { monsters: [mon(elf, { position: 'defense' })] }),
    );
    expect(s.players.opponent.monsters[0]?.position).toBe('attack');
  });

  it('mágica virada para baixo ocupa espaço e pode ser ativada depois', () => {
    const s = setup(baseGame(), 'player', { hand: [idOf('Raigeki'), 4, 5, 6, 7] });
    const set = applyAction(s, { type: 'play', handIndices: [0], faceDown: true }).state;
    expect(set.players.player.spells[0]?.faceDown).toBe(true);
    const next = applyAction(applyAction(set, { type: 'endTurn' }).state, { type: 'endTurn' }).state;
    setup(next, 'opponent', { monsters: [mon(petit)] });
    const used = applyAction(next, { type: 'activateSet', spellSlot: 0 }).state;
    expect(used.players.opponent.monsters[0]).toBeNull();
    expect(used.players.player.spells[0]).toBeNull();
  });

  it('permite ativar uma mágica baixada no mesmo turno da jogada', () => {
    const state = setup(baseGame(), 'player', { hand: [idOf('Raigeki'), 4, 5, 6, 7] });
    setup(state, 'opponent', { monsters: [mon(petit)] });
    const set = applyAction(state, { type: 'play', handIndices: [0], faceDown: true }).state;
    expect(set.hasPlayed).toBe(true);

    const activated = applyAction(set, { type: 'activateSet', spellSlot: 0 }).state;
    expect(activated.players.opponent.monsters[0]).toBeNull();
    expect(activated.hasPlayed).toBe(true);
    expect(activated.hasActivatedSet).toBe(true);
  });

  it('limita a uma ativação de carta baixada por turno e libera no próximo', () => {
    const state = baseGame();
    state.players.player.spells[0] = { uid: 9001, cardId: idOf('Sparks'), faceDown: true, turnsLeft: null };
    state.players.player.spells[1] = { uid: 9002, cardId: idOf('Hinotama'), faceDown: true, turnsLeft: null };
    const activated = applyAction(state, { type: 'activateSet', spellSlot: 0 }).state;
    expect(activated.hasActivatedSet).toBe(true);
    expect(() => applyAction(activated, { type: 'activateSet', spellSlot: 1 }))
      .toThrow('Você já ativou uma carta baixada neste turno');

    const nextPlayerTurn = applyAction(applyAction(activated, { type: 'endTurn' }).state, { type: 'endTurn' }).state;
    expect(nextPlayerTurn.hasActivatedSet).toBe(false);
    expect(applyAction(nextPlayerTurn, { type: 'activateSet', spellSlot: 1 }).state.hasActivatedSet).toBe(true);
  });

  it('cartas não suportadas (armadilhas) são recusadas', () => {
    const trap = db.cards.find((c) => c.kind === 'trap')!.id;
    const s = setup(baseGame(), 'player', { hand: [trap, 4, 5, 6, 7] });
    expect(() => applyAction(s, { type: 'play', handIndices: [0] })).toThrow();
  });

  it('dano de mágica pode encerrar a partida', () => {
    const s = setup(baseGame(), 'player', { hand: [idOf('Sparks'), 4, 5, 6, 7] });
    s.players.opponent.lp = 50;
    const r = applyAction(s, { type: 'play', handIndices: [0] });
    expect(r.state.winner).toBe('player');
  });
});

describe('equipamentos', () => {
  const equipId = idOf('Legendary Sword');
  const incompatible = db.cards.find((card) => card.kind === 'monster' && !db.canEquip(card.id, equipId));
  const compatible = db.cards.find((card) => card.kind === 'monster' && db.canEquip(card.id, equipId));
  expect(incompatible).toBeDefined();
  expect(compatible).toBeDefined();

  it('permite baixar e ativar um equipamento no mesmo turno', () => {
    const state = setup(baseGame(), 'player', {
      hand: [equipId, 4, 5, 6, 7],
      monsters: [mon(compatible!.id)],
    });
    const set = applyAction(state, { type: 'play', handIndices: [0], faceDown: true }).state;
    const activated = applyAction(set, { type: 'activateSet', spellSlot: 0, targetSlot: 0 }).state;

    expect(activated.players.player.spells[0]).toBeNull();
    expect(activated.players.player.monsters[0]?.equipCardIds).toContain(equipId);
    expect(activated.hasActivatedSet).toBe(true);
  });

  for (const owner of ['player', 'opponent'] as const) {
    it(`recusa Equip incompatível da mão de ${owner} sem consumir a carta`, () => {
      const state = asActive(setup(baseGame(), owner, {
        hand: [equipId, 4, 5, 6, 7],
        monsters: [mon(incompatible!.id)],
      }), owner);
      const before = structuredClone(state);

      expect(previewChain(state, owner, [0], 0)).toMatchObject({
        valid: false,
        reason: 'Esse equipamento não pode ser usado nesse monstro',
      });
      expect(() => applyAction(state, { type: 'play', handIndices: [0], fieldSlot: 0 }))
        .toThrow('Esse equipamento não pode ser usado nesse monstro');
      expect(state.players[owner].hand[0]).toBe(equipId);
      expect(state.players[owner].monsters[0]?.cardId).toBe(incompatible!.id);
      expect(state).toEqual(before);
    });

    it(`recusa Equip incompatível baixado por ${owner} e mantém a carta no campo`, () => {
      const state = asActive(setup(baseGame(), owner, {
        monsters: [mon(incompatible!.id)],
      }), owner);
      state.players[owner].spells[0] = { uid: 900 + (owner === 'player' ? 0 : 1), cardId: equipId, faceDown: true, turnsLeft: null };
      const before = structuredClone(state);

      expect(() => applyAction(state, { type: 'activateSet', spellSlot: 0, targetSlot: 0 }))
        .toThrow('Esse equipamento não pode ser usado nesse monstro');
      expect(state.players[owner].spells[0]).toMatchObject({ cardId: equipId, faceDown: true });
      expect(state.players[owner].monsters[0]?.cardId).toBe(incompatible!.id);
      expect(state).toEqual(before);
    });
  }
});

describe('ritual', () => {
  it('sacrifica os 3 monstros exigidos e invoca o resultado', () => {
    const info = db.getRitual(665)!;
    const s = setup(baseGame(), 'player', {
      hand: [665, 4, 5, 6, 7],
      monsters: info.materials.map((id) => mon(id)),
    });
    const r = applyAction(s, { type: 'play', handIndices: [0] });
    const ids = r.state.players.player.monsters.filter(Boolean).map((m) => m!.cardId);
    expect(ids).toEqual([info.result]);
  });

  it('recusa ritual sem os materiais', () => {
    const s = setup(baseGame(), 'player', { hand: [665, 4, 5, 6, 7] });
    expect(() => applyAction(s, { type: 'play', handIndices: [0] })).toThrow();
  });
});

describe('estado e limites', () => {
  it('applyAction não altera o estado de entrada', () => {
    const s = setup(baseGame(), 'player', { hand: [4, 5, 6, 7, 8] });
    const copy = structuredClone(s);
    applyAction(s, { type: 'play', handIndices: [0] });
    expect(s).toEqual(copy);
  });
});
