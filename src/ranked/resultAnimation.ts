import { getTierConfig } from './rankConfig';
import type { RankChangeKind, RankState } from './rankProgression';

/** Passos da animação de XP, derivados do resultado confirmado pelo servidor (puro e testável). */
export type XpStep =
  | { type: 'fill'; from: number; to: number }
  | { type: 'drain'; from: number; to: number }
  | { type: 'reset'; to: 0 | 1 }
  | { type: 'star-up'; stars: number }
  | { type: 'star-down'; stars: number }
  | { type: 'promotion'; tier: number; stars: number }
  | { type: 'demotion'; tier: number; stars: number };

const fraction = (state: RankState): number => Math.max(0, Math.min(1, state.xp / getTierConfig(state.tier).xpPerStar));

export function planXpAnimation(before: RankState, after: RankState, change: RankChangeKind, won: boolean): XpStep[] {
  const steps: XpStep[] = [];
  const from = fraction(before);
  const to = fraction(after);
  if (won) {
    if (change === 'promotion') {
      steps.push({ type: 'fill', from, to: 1 }, { type: 'promotion', tier: after.tier, stars: after.stars }, { type: 'reset', to: 0 });
    } else if (change === 'star-up') {
      steps.push({ type: 'fill', from, to: 1 }, { type: 'star-up', stars: after.stars });
      if (after.stars < 5) steps.push({ type: 'reset', to: 0 }, { type: 'fill', from: 0, to });
    } else {
      steps.push({ type: 'fill', from, to });
    }
    return steps;
  }
  if (change === 'star-down' || change === 'demotion') {
    if (before.stars < 5 || change === 'demotion') steps.push({ type: 'drain', from, to: 0 });
    steps.push(change === 'demotion' ? { type: 'demotion', tier: after.tier, stars: after.stars } : { type: 'star-down', stars: after.stars });
    steps.push({ type: 'reset', to: 1 }, { type: 'drain', from: 1, to });
    return steps;
  }
  steps.push({ type: 'drain', from, to });
  return steps;
}
