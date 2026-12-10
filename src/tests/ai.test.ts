import { describe, expect, it } from 'vitest';
import { chooseAction, playAITurn } from '../ai/opponentAI';
import { decideNextAction, planAttacks } from '../ai/decisionEngine';
import { observe } from '../ai/observation';
import { trapRisk } from '../ai/strategy';
import { db } from '../data';
import { applyAction, createGame } from '../engine/gameEngine';
import { fuseOrNull } from '../engine/fusionEngine';
import type { GameState } from '../types/game';
import { asActive, baseGame, idOf, mon, setup } from './helpers';

const bewd = idOf('Blue-eyes White Dragon');
const petit = idOf('Petit Dragon');
const elf = idOf('Mystical Elf');

const aiTurn = (s: GameState) => asActive(s, 'opponent');

describe('observação (informação oculta)', () => {
  it('não expõe a mão do adversário nem decks', () => {
    const s = baseGame();
    const obs = observe(s, 'opponent');
    expect(obs.foe.handCount).toBe(5);
    expect(Object.keys(obs.foe).sort()).toEqual(['deckCount', 'handCount', 'lp', 'monsters', 'spells', 'stats']);
    expect(JSON.stringify(obs)).not.toContain('"deck":');
  });

  it('monstros e mágicas virados para baixo aparecem sem identidade', () => {
    const s = baseGame();
    setup(s, 'player', { monsters: [mon(bewd, { faceDown: true, position: 'defense' }), mon(elf)] });
    s.players.player.spells[0] = { uid: 1, cardId: 337, faceDown: true, turnsLeft: null };
    const obs = observe(s, 'opponent');
    const hidden = obs.foe.monsters[0]!;
    expect(hidden.hidden).toBe(true);
    expect(Object.keys(hidden).sort()).toEqual(['hidden', 'position', 'slot']);
    expect(obs.foe.spells[0]).toEqual({ slot: 0, cardId: null });
    expect(JSON.stringify(obs.foe)).not.toContain(`"cardId":${bewd}`);
  });

  it('aprende o risco de armadilha pelo histórico público do adversário', () => {
    const s = baseGame();
    s.players.player.spells[0] = { uid: 1, cardId: 337, faceDown: true, turnsLeft: null };
    const fresh = trapRisk(observe(s, 'opponent'));
    s.stats.player = { ...s.stats.player, turns: 10, faceDownPlays: 20, trapsTriggered: 8 };
    const trapper = trapRisk(observe(s, 'opponent'));
    s.stats.player = { ...s.stats.player, trapsTriggered: 0 };
    const bluffer = trapRisk(observe(s, 'opponent'));
    expect(trapper).toBeGreaterThan(fresh);
    expect(bluffer).toBeLessThan(trapper);
  });

  it('mudar a mão do jogador não altera a decisão da IA', () => {
    const a = aiTurn(baseGame());
    const b = structuredClone(a);
    b.players.player.hand = [bewd, bewd, bewd, bewd, bewd];
    b.players.player.deck.reverse();
    expect(chooseAction(a)).toEqual(chooseAction(b));
  });

  it('mudar a identidade de um monstro oculto não altera a decisão da IA', () => {
    const a = aiTurn(baseGame());
    setup(a, 'player', { monsters: [mon(petit, { faceDown: true, position: 'defense' })] });
    const b = structuredClone(a);
    b.players.player.monsters[0] = mon(bewd, { faceDown: true, position: 'defense' });
    expect(chooseAction(a)).toEqual(chooseAction(b));
  });
});

describe('decisões da IA', () => {
  it('é determinística', () => {
    const s = aiTurn(baseGame(777));
    expect(chooseAction(s)).toEqual(chooseAction(structuredClone(s)));
  });

  it('invoca um monstro quando tem monstros na mão', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [bewd, petit, elf, 4, 5] }));
    const a = chooseAction(s);
    expect(a.type).toBe('play');
    if (a.type === 'play') expect(a.handIndices).toEqual([0]); // o mais forte
  });

  it('baixa uma Armadilha quando não há outra jogada útil na mão', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [681] }));
    expect(chooseAction(s)).toEqual({ type: 'play', handIndices: [0], faceDown: true });
  });

  it('funde quando o resultado compensa', () => {
    const monsters = db.cards.filter((c) => c.kind === 'monster' && c.id > 21);
    let pair: [number, number] | null = null;
    for (const a of monsters) {
      for (const b of monsters) {
        const r = fuseOrNull(a.id, b.id);
        if (r !== null && a.atk <= 1000 && b.atk <= 1000 && db.getCard(r).atk >= 2000) pair = [a.id, b.id];
        if (pair) break;
      }
      if (pair) break;
    }
    expect(pair).not.toBeNull();
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [...pair!, 4, 5, 6] }));
    const a = chooseAction(s);
    expect(a.type === 'play' && a.handIndices.length >= 2).toBe(true);
  });

  it('usa dano de mágica para vencer quando é letal', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [idOf('Sparks'), bewd, 4, 5, 6] }));
    s.players.player.lp = 50;
    setup(s, 'player', { monsters: [mon(bewd, { position: 'defense' })] });
    const r = playAITurn(s);
    expect(r.state.winner).toBe('opponent');
  });

  it('equipa um monstro do campo quando há equip compatível', () => {
    const treasure = idOf('Dragon Treasure');
    const curry = idOf('Red Medicine'); // sem utilidade com LP cheio
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [treasure, curry, curry, curry, curry], monsters: [mon(petit)] }));
    const a = chooseAction(s);
    expect(a.type === 'play' && a.fieldSlot === 0 && a.handIndices[0] === 0).toBe(true);
  });

  it('prefere invocar um monstro forte a equipar um fraco', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [idOf('Dragon Treasure'), elf, 4, 5, 6], monsters: [mon(petit)] }));
    const a = chooseAction(s);
    expect(a.type === 'play' && a.fieldSlot === undefined).toBe(true);
  });

  it('ataca diretamente quando o campo adversário está vazio (a partir do turno 2)', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [4, 5, 6, 7, 8], monsters: [mon(bewd)] }));
    s.hasPlayed = true;
    s.players.player.monsters.fill(null);
    expect(decideNextAction(observe(s, 'opponent'))).toEqual({ type: 'attack', attackerSlot: 0, target: 'direct' });
  });

  it('não ataca um monstro muito mais forte', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { monsters: [mon(petit, { star: 'Mars' })] }));
    s.hasPlayed = true;
    setup(s, 'player', { monsters: [mon(bewd, { star: 'Sun' })] });
    const a = decideNextAction(observe(s, 'opponent'));
    expect(a.type).not.toBe('attack');
  });

  it('no turno 1 a IA nunca ataca', () => {
    const s = setup(baseGame(), 'opponent', { monsters: [mon(bewd)] });
    s.active = 'opponent';
    s.hasPlayed = true;
    expect(decideNextAction(observe(s, 'opponent')).type).not.toBe('attack');
  });

  it('ataca primeiro quando os ataques já vencem, sem gastar a jogada', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [petit], monsters: [mon(bewd)] }));
    s.hasPlayed = false;
    s.players.player.monsters.fill(null);
    s.players.player.lp = 2500;
    expect(decideNextAction(observe(s, 'opponent'))).toEqual({ type: 'attack', attackerSlot: 0, target: 'direct' });
  });

  it('baixa para defesa virada para baixo um monstro ameaçado', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { monsters: [mon(petit)] }));
    s.hasPlayed = true;
    setup(s, 'player', { monsters: [mon(bewd)] });
    expect(decideNextAction(observe(s, 'opponent'))).toEqual({
      type: 'setPosition',
      slot: 0,
      position: 'defense',
      faceDown: true,
    });
  });

  it('não tenta baixar armadilha quando as zonas de mágica estão cheias', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [681] }));
    s.players.opponent.spells = s.players.opponent.spells.map((_, i) => ({
      uid: 100 + i,
      cardId: 337,
      faceDown: true,
      turnsLeft: null,
    }));
    expect(decideNextAction(observe(s, 'opponent')).type).toBe('endTurn');
  });

  it('usa remoção para liberar o campo e vencer no mesmo turno', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { hand: [337, petit], monsters: [mon(bewd)] }));
    s.players.player.lp = 3000;
    setup(s, 'player', { monsters: [mon(elf, { position: 'defense' })] });
    const a = decideNextAction(observe(s, 'opponent'));
    expect(a).toEqual({ type: 'play', handIndices: [0] });
    expect(playAITurn(s).state.winner).toBe('opponent');
  });

  it('ordena os ataques para limpar o campo e ainda atacar direto com o monstro fraco', () => {
    const s = aiTurn(setup(baseGame(), 'opponent', { monsters: [mon(elf), mon(bewd)] }));
    s.hasPlayed = true;
    s.players.player.lp = 10000;
    setup(s, 'player', { monsters: [mon(elf, { position: 'defense' })] });
    const plan = planAttacks(observe(s, 'opponent'));
    expect(plan).not.toBeNull();
    expect(plan?.actions[0]).toEqual({ attackerSlot: 1, target: 0 });
    expect(plan?.actions).toContainEqual({ attackerSlot: 0, target: 'direct' });
  });

  it('um turno completo termina passando a vez', () => {
    const s = aiTurn(baseGame(31));
    const r = playAITurn(s);
    expect(r.state.active).toBe('player');
    expect(r.actions[r.actions.length - 1]?.type).toBe('endTurn');
  });
});

describe('partidas completas sem intervenção humana', () => {
  /** Joga IA contra IA e confere que TODA ação escolhida é aceita pelo motor (sem fallback). */
  function simulate(seed: number) {
    let state = createGame({ seed, playerDeck: db.starterDeck.cards, duelistId: 1 }).state;
    let steps = 0;
    let attacks = 0;
    let fusions = 0;
    while (!state.winner && steps < 4000) {
      const action = chooseAction(state, state.active);
      const r = applyAction(state, action); // lança se a IA propuser jogada ilegal
      attacks += r.events.filter((e) => e.type === 'attack').length;
      fusions += r.events.filter((e) => e.type === 'fusion').length;
      state = r.state;
      steps++;
    }
    return { state, steps, attacks, fusions };
  }

  it('50 partidas terminam com vencedor e sem jogadas ilegais', () => {
    let attacks = 0;
    let fusions = 0;
    const reasons = new Set<string>();
    for (let seed = 1; seed <= 50; seed++) {
      const r = simulate(seed);
      expect(r.state.winner).not.toBeNull();
      reasons.add(r.state.winReason ?? '');
      attacks += r.attacks;
      fusions += r.fusions;
    }
    expect(attacks).toBeGreaterThan(0);
    expect(fusions).toBeGreaterThan(0);
    expect(reasons.size).toBeGreaterThan(0);
  });

  it('a IA joga o turno do oponente contra um jogador passivo e a partida acaba', () => {
    let state = createGame({ seed: 4242, playerDeck: db.starterDeck.cards, duelistId: 1 }).state;
    for (let i = 0; i < 400 && !state.winner; i++) {
      state =
        state.active === 'player'
          ? applyAction(state, { type: 'endTurn' }).state
          : playAITurn(state, 'opponent').state;
    }
    expect(state.winner).not.toBeNull();
  });
});
