import { describe, expect, it } from 'vitest';
import { planXpAnimation } from '../ranked/resultAnimation';
import { applyLoss, applyWin, type RankState } from '../ranked/rankProgression';

const st = (tier: number, stars: number, xp: number): RankState => ({ tier: tier as RankState['tier'], stars, xp });
const run = (before: RankState, won: boolean) => { const o = won ? applyWin(before) : applyLoss(before); return planXpAnimation(o.before, o.after, o.change, won); };

describe('plano da animação de XP', () => {
  it('vitória simples: só enche a barra', () => {
    expect(run(st(1, 1, 0), true)).toEqual([{ type: 'fill', from: 0, to: 0.5 }]);
  });
  it('nova estrela: enche até o fim, acende a estrela, zera e enche o resto', () => {
    expect(run(st(1, 1, 80), true).map((s) => s.type)).toEqual(['fill', 'star-up', 'reset', 'fill']);
  });
  it('5ª estrela: termina com a barra cheia, sem zerar', () => {
    expect(run(st(1, 4, 80), true).map((s) => s.type)).toEqual(['fill', 'star-up']);
  });
  it('promoção: pulso final, troca de elo e barra zerada', () => {
    const steps = run(st(2, 5, 150), true);
    expect(steps.map((s) => s.type)).toEqual(['fill', 'promotion', 'reset']);
    expect(steps[1]).toMatchObject({ tier: 3, stars: 1 });
  });
  it('derrota simples: esvazia parcialmente', () => {
    expect(run(st(3, 2, 100), false)).toEqual([{ type: 'drain', from: 100 / 225, to: 65 / 225 }]);
  });
  it('perda de estrela e rebaixamento passam pelo zero e reenchem a barra anterior', () => {
    expect(run(st(2, 3, 5), false).map((s) => s.type)).toEqual(['drain', 'star-down', 'reset', 'drain']);
    expect(run(st(3, 1, 10), false).map((s) => s.type)).toEqual(['drain', 'demotion', 'reset', 'drain']);
  });
  it('perder com 5 estrelas cheias perde a estrela direto e esvazia a partir de 100%', () => {
    expect(run(st(2, 5, 150), false).map((s) => s.type)).toEqual(['star-down', 'reset', 'drain']);
  });
});
