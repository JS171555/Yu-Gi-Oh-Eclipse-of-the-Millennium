import { describe, expect, it } from 'vitest';
import { db } from '../data';
import { resolveBattle, directAttackDamage } from '../engine/battleRules';
import { effectiveStats, terrainModifier } from '../engine/fieldEngine';
import { starAdvantage } from '../engine/guardianStars';
import { applyAction } from '../engine/gameEngine';
import { positionBlockReason } from '../engine/queries';
import { asActive, baseGame, idOf, mon, setup } from './helpers';

const bewd = idOf('Blue-eyes White Dragon'); // 3000/2500
const petit = idOf('Petit Dragon'); // 600/700 dragão
const elf = idOf('Mystical Elf'); // 800/2000

describe('estrelas guardiãs', () => {
  it('ciclo Sun > Moon > Venus > Mercury > Sun', () => {
    expect(starAdvantage('Sun', 'Moon')).toBe('attacker');
    expect(starAdvantage('Moon', 'Sun')).toBe('defender');
    expect(starAdvantage('Moon', 'Venus')).toBe('attacker');
    expect(starAdvantage('Venus', 'Mercury')).toBe('attacker');
    expect(starAdvantage('Mercury', 'Sun')).toBe('attacker');
  });
  it('ciclo Mars > Jupiter > Saturn > Uranus > Pluto > Neptune > Mars', () => {
    expect(starAdvantage('Mars', 'Jupiter')).toBe('attacker');
    expect(starAdvantage('Jupiter', 'Saturn')).toBe('attacker');
    expect(starAdvantage('Saturn', 'Uranus')).toBe('attacker');
    expect(starAdvantage('Uranus', 'Pluto')).toBe('attacker');
    expect(starAdvantage('Pluto', 'Neptune')).toBe('attacker');
    expect(starAdvantage('Neptune', 'Mars')).toBe('attacker');
  });
  it('estrelas de grupos diferentes ou iguais não têm vantagem', () => {
    expect(starAdvantage('Sun', 'Mars')).toBeNull();
    expect(starAdvantage('Sun', 'Sun')).toBeNull();
    expect(starAdvantage('Sun', 'Venus')).toBeNull();
  });
});

describe('batalha: alvo em ataque', () => {
  it('ATK maior destrói o defensor e o controlador perde a diferença', () => {
    const o = resolveBattle(mon(bewd, { star: 'Sun' }), mon(petit, { star: 'Mars' }), null);
    expect(o.defenderDestroyed).toBe(true);
    expect(o.attackerDestroyed).toBe(false);
    expect(o.damageToDefender).toBe(3000 - 600);
    expect(o.damageToAttacker).toBe(0);
  });
  it('ATK menor destrói o atacante e ele perde a diferença', () => {
    const o = resolveBattle(mon(petit, { star: 'Mars' }), mon(bewd, { star: 'Sun' }), null);
    expect(o.attackerDestroyed).toBe(true);
    expect(o.damageToAttacker).toBe(2400);
  });
  it('empate destrói os dois sem dano', () => {
    const o = resolveBattle(mon(petit, { star: 'Mars' }), mon(petit, { star: 'Mars' }), null);
    expect(o.attackerDestroyed && o.defenderDestroyed).toBe(true);
    expect(o.damageToAttacker + o.damageToDefender).toBe(0);
  });
});

describe('batalha: alvo em defesa', () => {
  it('ATK > DEF destrói sem dano a LP', () => {
    const o = resolveBattle(mon(bewd, { star: 'Sun' }), mon(elf, { position: 'defense', star: 'Mars' }), null);
    expect(o.defenderDestroyed).toBe(true);
    expect(o.damageToDefender).toBe(0);
  });
  it('ATK < DEF: ninguém é destruído e o atacante perde a diferença', () => {
    const o = resolveBattle(mon(petit, { star: 'Mars' }), mon(elf, { position: 'defense', star: 'Sun' }), null);
    expect(o.defenderDestroyed).toBe(false);
    expect(o.attackerDestroyed).toBe(false);
    expect(o.damageToAttacker).toBe(2000 - 600);
  });
  it('ATK = DEF: nada acontece', () => {
    const cards = db.cards.filter((c) => c.kind === 'monster');
    const att = cards.find((c) => c.atk > 0 && cards.some((d) => d.def === c.atk))!;
    const def = cards.find((d) => d.def === att.atk)!;
    const o = resolveBattle(mon(att.id, { star: 'Sun' }), mon(def.id, { position: 'defense', star: 'Mars' }), null);
    expect(o.defenderDestroyed).toBe(false);
    expect(o.attackerDestroyed).toBe(false);
    expect(o.damageToAttacker + o.damageToDefender).toBe(0);
  });
  it('estrela vantajosa do atacante soma +500 ao ATK', () => {
    // Petit (600) com estrela forte contra elfo em defesa (DEF 2000): 1100 < 2000
    const o = resolveBattle(mon(petit, { star: 'Sun' }), mon(elf, { position: 'defense', star: 'Moon' }), null);
    expect(o.starWinner).toBe('attacker');
    expect(o.attackerValue).toBe(1100);
  });
  it('estrela vantajosa do defensor soma +500 ao ATK e à DEF dele', () => {
    const o = resolveBattle(mon(petit, { star: 'Moon' }), mon(elf, { position: 'defense', star: 'Sun' }), null);
    expect(o.starWinner).toBe('defender');
    expect(o.defenderValue).toBe(2500);
  });
});

describe('estatísticas efetivas, terreno e equips', () => {
  it('equip soma 500 por nível; maldição subtrai; nunca abaixo de 0', () => {
    expect(effectiveStats({ cardId: petit, equipLevels: 1, curseLevels: 0 }, null)).toEqual({ atk: 1100, def: 1200 });
    expect(effectiveStats({ cardId: petit, equipLevels: 0, curseLevels: 2 }, null)).toEqual({ atk: 0, def: 0 });
  });
  it('terreno: Mountain beneficia Dragões; Umi prejudica Machine/Pyro', () => {
    expect(terrainModifier('mountain', 'Dragon')).toBe(500);
    expect(terrainModifier('mountain', 'Warrior')).toBe(0);
    expect(terrainModifier('umi', 'Machine')).toBe(-500);
    expect(terrainModifier('umi', 'Aqua')).toBe(500);
    expect(terrainModifier('yami', 'Fairy')).toBe(-500);
    expect(terrainModifier(null, 'Dragon')).toBe(0);
    expect(effectiveStats({ cardId: petit, equipLevels: 0, curseLevels: 0 }, 'mountain').atk).toBe(1100);
  });
  it('ataque direto causa o ATK atual do atacante', () => {
    expect(directAttackDamage(mon(bewd), null)).toBe(3000);
    expect(directAttackDamage(mon(bewd, { equipLevels: 1 }), 'mountain')).toBe(4000);
  });
});

describe('ataque pelo motor', () => {
  it('não é possível atacar no turno 1', () => {
    const s = setup(baseGame(), 'player', { monsters: [mon(bewd)] });
    expect(() => applyAction(s, { type: 'attack', attackerSlot: 0, target: 'direct' })).toThrow();
  });

  it('ataque direto desconta LP; monstro só ataca uma vez', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(bewd)] }), 'player');
    s.players.opponent.monsters.fill(null);
    const r = applyAction(s, { type: 'attack', attackerSlot: 0, target: 'direct' });
    expect(r.state.players.opponent.lp).toBe(5000);
    expect(() => applyAction(r.state, { type: 'attack', attackerSlot: 0, target: 'direct' })).toThrow();
  });

  it('ataque direto é recusado se há monstros no campo adversário', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(bewd)] }), 'player');
    setup(s, 'opponent', { monsters: [mon(petit)] });
    expect(() => applyAction(s, { type: 'attack', attackerSlot: 0, target: 'direct' })).toThrow();
  });

  it('monstro virado para baixo é revelado e destruído; vai ao cemitério', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(bewd, { star: 'Sun' })] }), 'player');
    setup(s, 'opponent', { monsters: [mon(elf, { faceDown: true, position: 'defense', star: 'Mars' })] });
    const r = applyAction(s, { type: 'attack', attackerSlot: 0, target: 0 });
    expect(r.state.players.opponent.monsters[0]).toBeNull();
    expect(r.state.players.opponent.graveyard).toContain(elf);
    expect(r.events.some((e) => e.type === 'flip')).toBe(true);
    expect(r.state.players.opponent.lp).toBe(8000);
  });

  it('atacante que perde em defesa sofre dano e sobrevive', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(petit, { star: 'Mars' })] }), 'player');
    setup(s, 'opponent', { monsters: [mon(elf, { position: 'defense', star: 'Sun' })] });
    const r = applyAction(s, { type: 'attack', attackerSlot: 0, target: 0 });
    expect(r.state.players.player.lp).toBe(8000 - 1400);
    expect(r.state.players.player.monsters[0]).not.toBeNull();
  });

  it('monstro em defesa que ataca vira para ataque e trava a posição', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(bewd, { position: 'defense' })] }), 'player');
    s.players.opponent.monsters.fill(null);
    const r = applyAction(s, { type: 'attack', attackerSlot: 0, target: 'direct' });
    expect(r.state.players.player.monsters[0]?.position).toBe('attack');
    expect(() => applyAction(r.state, { type: 'setPosition', slot: 0, position: 'defense' })).toThrow();
  });

  it('alternar entre ataque e defesa preserva se a carta está virada para baixo ou para cima', () => {
    const s = asActive(setup(baseGame(), 'player', {
      monsters: [
        mon(bewd),
        mon(elf, { faceDown: true, position: 'defense' }),
        mon(elf, { faceDown: true, position: 'attack' }),
        mon(bewd),
      ],
    }), 'player');
    expect(() => applyAction(s, { type: 'setPosition', slot: 0, position: 'attack' })).toThrow();
    expect(positionBlockReason(s, 'player', 1)).toBeNull();
    expect(positionBlockReason(s, 'player', 2)).toBeNull();

    const defenseToAttack = applyAction(s, { type: 'setPosition', slot: 1, position: 'attack' });
    expect(defenseToAttack.state.players.player.monsters[1]).toMatchObject({ faceDown: true, position: 'attack' });
    expect(defenseToAttack.events).toContainEqual({ type: 'position', player: 'player', slot: 1, position: 'attack', faceDown: true });

    const attackToDefense = applyAction(defenseToAttack.state, { type: 'setPosition', slot: 1, position: 'defense' });
    expect(attackToDefense.state.players.player.monsters[1]).toMatchObject({ faceDown: true, position: 'defense' });

    const hiddenAttackToDefense = applyAction(s, { type: 'setPosition', slot: 2, position: 'defense' });
    expect(hiddenAttackToDefense.state.players.player.monsters[2]).toMatchObject({ faceDown: true, position: 'defense' });

    const visibleAttackToDefense = applyAction(s, { type: 'setPosition', slot: 3, position: 'defense' });
    expect(visibleAttackToDefense.state.players.player.monsters[3]).toMatchObject({ faceDown: false, position: 'defense' });
  });

  it('LP chega a zero → fim de partida e ações bloqueadas', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(bewd)] }), 'player');
    s.players.opponent.monsters.fill(null);
    s.players.opponent.lp = 3000;
    const r = applyAction(s, { type: 'attack', attackerSlot: 0, target: 'direct' });
    expect(r.state.winner).toBe('player');
    expect(r.state.winReason).toBe('life-points');
    expect(r.state.players.opponent.lp).toBe(0);
    expect(r.state.phase).toBe('ended');
    expect(() => applyAction(r.state, { type: 'endTurn' })).toThrow();
  });

  it('derrota do jogador por dano de rebote', () => {
    const s = asActive(setup(baseGame(), 'player', { monsters: [mon(petit, { star: 'Mars' })], lp: 1000 }), 'player');
    setup(s, 'opponent', { monsters: [mon(elf, { position: 'defense', star: 'Sun' })] });
    const r = applyAction(s, { type: 'attack', attackerSlot: 0, target: 0 });
    expect(r.state.winner).toBe('opponent');
  });
});
