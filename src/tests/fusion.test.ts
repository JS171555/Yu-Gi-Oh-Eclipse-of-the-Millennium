import { describe, expect, it } from 'vitest';
import { buildPlacement } from '../components/PlacementPicker';
import { db } from '../data';
import { applyAction, evaluateChain, previewChain } from '../engine/gameEngine';
import { fuseOrNull, resolveChain } from '../engine/fusionEngine';
import { equipLevelsOf, isSupported } from '../engine/cardEffects';
import { baseGame, idOf, mon, setup } from './helpers';

const elf = idOf('Mystical Elf');
const leg = idOf('Right Leg of the Forbidden One');
const darkElf = idOf('Dark Elf');

describe('fusão', () => {
  it('funde duas cartas nas duas ordens', () => {
    expect(fuseOrNull(elf, leg)).toBe(darkElf);
    expect(fuseOrNull(leg, elf)).toBe(darkElf);
  });

  it('cadeia incompatível descarta o monstro anterior e preserva o último', () => {
    const a = idOf('Petit Dragon');
    const b = idOf('Mystical Elf');
    if (fuseOrNull(a, b) !== null) throw new Error('par de teste inválido');
    const r = resolveChain([a, b], equipLevelsOf);
    expect(r.monster?.cardId).toBe(b);
    expect(r.discarded).toEqual([a]);
    expect(r.discardedInputIndices).toEqual([0]);
  });

  it('rastreia os materiais originais descartados depois de uma fusão intermediária', () => {
    const chain = [
      idOf('Mystical Elf'),
      idOf('Mushroom Man'),
      idOf('Hitotsu-me Giant'),
      idOf('Baby Dragon'),
    ];
    const result = resolveChain(chain, equipLevelsOf);
    expect(result.discarded).toEqual([idOf('Queen of Autumn Leaves')]);
    expect(result.discardedInputIndices).toEqual([0, 1]);
    expect(result.monster?.cardId).toBe(idOf('Koumori Dragon'));
  });

  it('equip legítimo adiciona níveis; equip ilegítimo é descartado', () => {
    const dragon = idOf('Petit Dragon');
    const treasure = idOf('Dragon Treasure');
    const ok = resolveChain([dragon, treasure], equipLevelsOf);
    expect(ok.monster?.equipLevels).toBe(1);
    expect(ok.discardedInputIndices).toEqual([]);
    const elfCard = idOf('Mystical Elf');
    const bad = resolveChain([elfCard, treasure], equipLevelsOf);
    expect(bad.monster?.equipLevels).toBe(0);
    expect(bad.discarded).toEqual([treasure]);
    expect(bad.discardedInputIndices).toEqual([1]);
  });

  it('equip antes do monstro também equipa', () => {
    const r = resolveChain([idOf('Dragon Treasure'), idOf('Petit Dragon')], equipLevelsOf);
    expect(r.monster?.equipLevels).toBe(1);
  });

  it('Reverse Trap reverte e consome Equip usado numa cadeia', () => {
    const treasure = idOf('Dragon Treasure');
    const dragon = idOf('Petit Dragon');
    const state = setup(baseGame(), 'player', { hand: [treasure, dragon, 4, 5, 6] });
    state.players.opponent.spells[0] = { uid: 9300, cardId: 689, faceDown: true, turnsLeft: null };

    expect(previewChain(state, 'player', [0, 1]).chain?.monster?.equipLevels).toBe(-1);
    const result = applyAction(state, { type: 'play', handIndices: [0, 1] });
    expect(result.state.players.player.monsters[0]?.equipLevels).toBe(-1);
    expect(result.state.players.player.monsters[0]?.equipCardIds).toContain(treasure);
    expect(result.state.players.player.graveyard).not.toContain(treasure);
    expect(result.state.players.opponent.graveyard).toContain(689);
    expect(result.state.stats.opponent.trapsTriggered).toBe(1);
  });

  it('cadeia só de equips não gera monstro', () => {
    expect(evaluateChain([idOf('Dragon Treasure')]).valid).toBe(false);
  });

  it('preserva o monstro e descarta a magia incompatível, qualquer que seja a ordem', () => {
    const monster = idOf('Petit Dragon');
    const magic = idOf('Sparks');
    expect(fuseOrNull(monster, magic)).toBeNull();
    for (const pair of [[monster, magic], [magic, monster]]) {
      const result = resolveChain(pair, equipLevelsOf);
      expect(result.monster?.cardId).toBe(monster);
      expect(result.discarded).toEqual([magic]);
    }

    const s = setup(baseGame(), 'player', { hand: [monster, magic, 4, 5, 6] });
    const preview = previewChain(s, 'player', [0, 1]);
    expect(preview.valid).toBe(true);
    expect(preview.fallbackPlay).toBeUndefined();
    expect(preview.resultCardId).toBe(monster);
    expect(preview.chain?.discarded).toEqual([magic]);
    const result = applyAction(s, { type: 'play', handIndices: [0, 1] });
    expect(result.state.players.player.monsters[0]?.cardId).toBe(monster);
    expect(result.state.players.player.graveyard).toEqual([magic]);
    expect(result.state.players.opponent.lp).toBe(8000);
  });

  it('usa a tabela do jogo para uma fusão válida entre monstro e magia', () => {
    const monster = idOf('Zanki');
    const magic = idOf('Warrior Elimination');
    const resultId = idOf('Armored Zombie');
    expect(fuseOrNull(monster, magic)).toBe(resultId);
    const s = setup(baseGame(), 'player', { hand: [monster, magic, 4, 5, 6] });
    const preview = previewChain(s, 'player', [0, 1]);
    expect(preview.valid).toBe(true);
    expect(preview.resultCardId).toBe(resultId);
    const result = applyAction(s, { type: 'play', handIndices: [0, 1] });
    expect(result.state.players.player.monsters[0]?.cardId).toBe(resultId);
    expect(result.events.some((event) => event.type === 'fusion' && event.resultId === resultId)).toBe(true);
  });

  it('joga normalmente uma magia suportada produzida por uma fusão válida', () => {
    const harpie = idOf('Harpie Lady');
    const featherDuster = idOf("Harpie's Feather Duster");
    expect(fuseOrNull(harpie, harpie)).toBe(featherDuster);
    const s = setup(baseGame(), 'player', { hand: [harpie, harpie, 4, 5, 6] });
    const preview = previewChain(s, 'player', [0, 1]);
    expect(preview.valid).toBe(true);
    expect(preview.resultCardId).toBe(featherDuster);
    const result = applyAction(s, { type: 'play', handIndices: [0, 1] });
    expect(result.state.players.player.graveyard).toEqual([harpie, harpie, featherDuster]);
    expect(result.events.some((event) => event.type === 'magic' && event.cardId === featherDuster)).toBe(true);
  });

  it('suporta Armadilhas para serem baixadas, mas não como jogada autônoma de uma cadeia', () => {
    const trap = db.cards.find((card) => card.kind === 'trap')!;
    expect(isSupported(trap)).toBe(true);
    expect(evaluateChain([trap.id]).valid).toBe(false);
    const combined = evaluateChain([idOf('Petit Dragon'), trap.id]);
    expect(combined.valid).toBe(true);
    expect(combined.chain?.discarded).toEqual([trap.id]);
  });

  it('jogar uma fusão consome as cartas, invoca o resultado e usa a jogada do turno', () => {
    const s = setup(baseGame(), 'player', { hand: [elf, leg, 4, 5, 6] });
    const prev = previewChain(s, 'player', [0, 1]);
    expect(prev.valid).toBe(true);
    expect(prev.resultCardId).toBe(darkElf);
    const r = applyAction(s, { type: 'play', handIndices: [0, 1] });
    const m = r.state.players.player.monsters[0]!;
    expect(m.cardId).toBe(darkElf);
    expect(m.isFusionResult).toBe(true);
    expect(r.state.players.player.hand).toEqual([4, 5, 6]);
    expect(r.state.players.player.graveyard).toEqual([elf, leg]);
    expect(r.state.hasPlayed).toBe(true);
    expect(r.events.some((e) => e.type === 'fusion')).toBe(true);
    // original imutável
    expect(s.players.player.monsters[0]).toBeNull();
    const direct = setup(baseGame(), 'player', { hand: [darkElf, 4, 5, 6, 7] });
    const directResult = applyAction(direct, { type: 'play', handIndices: [0] });
    expect(directResult.state.players.player.monsters[0]).toMatchObject({ cardId: darkElf, isFusionResult: false });
  });

  it('tentativa incompatível descarta a anterior e invoca a última carta normalmente', () => {
    const a = idOf('Petit Dragon');
    const b = idOf('Mystical Elf');
    const s = setup(baseGame(), 'player', { hand: [a, b, 4, 5, 6] });
    const preview = previewChain(s, 'player', [0, 1]);
    expect(preview.valid).toBe(true);
    expect(preview.fallbackPlay).toBe(true);
    expect(preview.reason).toContain('última será jogada normalmente');
    const r = applyAction(s, { type: 'play', handIndices: [0, 1] });
    expect(r.state.players.player.hand).toEqual([4, 5, 6]);
    expect(r.state.players.player.monsters[0]?.cardId).toBe(b);
    expect(r.state.players.player.graveyard).toEqual([a]);
    expect(r.events.some((event) => event.type === 'fusion-failed')).toBe(true);
    expect(r.state.hasPlayed).toBe(true);
  });

  it('aplica a posição escolhida ao confirmar o resultado de uma fusão falha', () => {
    const a = idOf('Petit Dragon');
    const b = idOf('Mystical Elf');
    const s = setup(baseGame(), 'player', { hand: [a, b, 4, 5, 6] });
    const placement = { position: 'defense' as const, faceDown: false, star: db.getCard(b).stars![1] };
    const r = applyAction(s, { type: 'play', handIndices: [0, 1], placement });

    expect(r.state.players.player.monsters[0]).toMatchObject({ cardId: b, position: 'defense', faceDown: false, star: placement.star });
    expect(r.state.players.player.graveyard).toEqual([a]);
    expect(r.events.some((event) => event.type === 'fusion-failed')).toBe(true);
  });

  it('invoca a última carta clicada mesmo quando sua posição na mão vem antes', () => {
    const a = idOf('Petit Dragon');
    const b = idOf('Mystical Elf');
    const s = setup(baseGame(), 'player', { hand: [a, b, 4, 5, 6] });
    const r = applyAction(s, { type: 'play', handIndices: [1, 0] });
    expect(r.state.players.player.hand).toEqual([4, 5, 6]);
    expect(r.state.players.player.graveyard).toEqual([b]);
    expect(r.state.players.player.monsters[0]?.cardId).toBe(a);
  });

  it('sem monstro no par incompatível descarta a primeira carta e joga a última normalmente', () => {
    const lastMagic = idOf('Sparks');
    const firstMagic = db.cards.find((card) => card.kind === 'magic'
      && card.id !== lastMagic
      && isSupported(card)
      && fuseOrNull(card.id, lastMagic) === null)?.id;
    expect(firstMagic).toBeDefined();
    const s = setup(baseGame(), 'player', { hand: [firstMagic!, lastMagic, 4, 5, 6] });
    const preview = previewChain(s, 'player', [0, 1]);
    expect(preview.valid).toBe(true);
    expect(preview.fallbackPlay).toBe(true);
    const r = applyAction(s, { type: 'play', handIndices: [0, 1] });
    expect(r.state.players.player.hand).toEqual([4, 5, 6]);
    expect(r.state.players.player.graveyard).toEqual([firstMagic, lastMagic]);
    expect(r.state.players.opponent.lp).toBe(7950);
    expect(r.state.players.player.monsters.every((slot) => slot === null)).toBe(true);
  });

  it('tentativa incompatível com monstro do campo descarta o anterior e invoca a carta da mão', () => {
    const a = idOf('Petit Dragon');
    const b = idOf('Mystical Elf');
    const s = setup(baseGame(), 'player', { hand: [b, 4, 5, 6, 7], monsters: [mon(a)] });
    const r = applyAction(s, { type: 'play', handIndices: [0], fieldSlot: 0 });
    expect(r.state.players.player.monsters[0]?.cardId).toBe(b);
    expect(r.state.players.player.hand).toEqual([4, 5, 6, 7]);
    expect(r.state.players.player.graveyard).toEqual([a]);
    expect(r.events.some((event) => event.type === 'fusion-failed')).toBe(true);
  });

  it('fundir um monstro do campo com uma carta da mão substitui o monstro no mesmo espaço', () => {
    const s = setup(baseGame(), 'player', { hand: [leg, 4, 5, 6, 7], monsters: [null, mon(elf)] });
    const r = applyAction(s, { type: 'play', handIndices: [0], fieldSlot: 1 });
    expect(r.state.players.player.monsters[1]?.cardId).toBe(darkElf);
    expect(r.state.players.player.monsters[0]).toBeNull();
  });

  it('equip em monstro do campo é aplicado no lugar (mantém posição e estrela)', () => {
    const dragon = idOf('Petit Dragon');
    const treasure = idOf('Dragon Treasure');
    const m = mon(dragon, { position: 'defense', star: db.getCard(dragon).stars![1] });
    const s = setup(baseGame(), 'player', { hand: [treasure, 4, 5, 6, 7], monsters: [m] });
    const r = applyAction(s, { type: 'play', handIndices: [0], fieldSlot: 0 });
    const after = r.state.players.player.monsters[0]!;
    expect(after.equipLevels).toBe(1);
    expect(after.position).toBe('defense');
    expect(after.star).toBe(m.star);
    expect(after.uid).toBe(m.uid);
  });

  it('só uma jogada por turno', () => {
    const s = setup(baseGame(), 'player', { hand: [4, 5, 6, 7, 8] });
    const r = applyAction(s, { type: 'play', handIndices: [0] });
    expect(() => applyAction(r.state, { type: 'play', handIndices: [0] })).toThrow();
  });

  it('não invoca com campo cheio, mas permite fundir sobre um monstro do campo', () => {
    const full = [mon(elf), mon(4), mon(4), mon(4), mon(4)];
    const s = setup(baseGame(), 'player', { hand: [leg, 4, 5, 6, 7], monsters: full });
    expect(() => applyAction(s, { type: 'play', handIndices: [1] })).toThrow('Não há espaço livre para monstros');
    const fusedOnField = applyAction(s, { type: 'play', handIndices: [0], fieldSlot: 0 });
    expect(fusedOnField.state.players.player.monsters[0]?.cardId).toBe(darkElf);
    expect(fusedOnField.state.players.player.monsters.every(Boolean)).toBe(true);
  });
});

describe('estrelas guardiãs na invocação', () => {
  it('aceita só as estrelas do monstro', () => {
    const s = setup(baseGame(), 'player', { hand: [4, 5, 6, 7, 8] });
    const stars = db.getCard(4).stars!;
    const ok = applyAction(s, { type: 'play', handIndices: [0], placement: { position: 'attack', faceDown: false, star: stars[1] } });
    expect(ok.state.players.player.monsters[0]?.star).toBe(stars[1]);
    expect(() =>
      applyAction(s, { type: 'play', handIndices: [0], placement: { position: 'attack', faceDown: false, star: 'Pluto' } }),
    ).toThrow();
  });

  it('monstro virado para baixo fica em defesa', () => {
    const s = setup(baseGame(), 'player', { hand: [4, 5, 6, 7, 8] });
    const placement = buildPlacement(db.getCard(4), 'facedown', 0);
    const r = applyAction(s, { type: 'play', handIndices: [0], placement });
    const m = r.state.players.player.monsters[0]!;
    expect(m.faceDown).toBe(true);
    expect(m.position).toBe('defense');
  });

  it('invoca em ataque oculto sem expor a identidade no estado da carta', () => {
    const s = setup(baseGame(), 'player', { hand: [4, 5, 6, 7, 8] });
    const placement = buildPlacement(db.getCard(4), 'attack-facedown', 0);
    expect(placement).toMatchObject({ position: 'attack', faceDown: true });
    const r = applyAction(s, { type: 'play', handIndices: [0], placement });
    const m = r.state.players.player.monsters[0]!;
    expect(m.faceDown).toBe(true);
    expect(m.position).toBe('attack');
  });
});
