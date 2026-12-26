import { effectiveStats } from '../engine/fieldEngine';
import { STAR_BONUS, starAdvantage } from '../engine/guardianStars';
import type { GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import type { GuardianStarName } from '../types/card';
import { STAR_INFO } from './labels';
import { areEffectsDisabled, shouldReduceMotion } from '../store/settingsStore';
import { somGuardianStar } from './duelSfx';
import '../star-boost.css';

/** Tempo que a carta com vantagem de Guardian Star usa para "ganhar força" antes do golpe chegar. */
export const STAR_BOOST_LEAD_MS = 1000;

export interface StarBoost {
  /** Quem recebe os +500: o atacante (ATK) ou o defensor (ATK em ataque, DEF em defesa). */
  side: 'attacker' | 'defender';
  star: GuardianStarName;
  stat: 'ATK' | 'DEF';
  from: number;
  to: number;
}

/** Calcula, a partir do estado ANTES da ação, se a batalha dá vantagem de estrela (mesma regra do motor). */
export function computeStarBoost(game: GameState | null | undefined, attacker: PlayerId, attackerSlot: number, target: number | 'direct'): StarBoost | null {
  try {
    if (!game || target === 'direct') return null;
    const defender: PlayerId = attacker === 'player' ? 'opponent' : 'player';
    const a = game.players[attacker].monsters[attackerSlot];
    const d = game.players[defender].monsters[target];
    if (!a || !d || a.faceDown || !a.cardId || !d.cardId) return null;
    const winner = starAdvantage(a.star, d.star);
    if (!winner) return null;
    if (winner === 'attacker') {
      const from = effectiveStats(a, game.terrain).atk;
      return { side: 'attacker', star: a.star, stat: 'ATK', from, to: from + STAR_BONUS };
    }
    const stats = effectiveStats(d, game.terrain);
    const stat = d.position === 'defense' ? 'DEF' : 'ATK';
    const from = stat === 'DEF' ? stats.def : stats.atk;
    return { side: 'defender', star: d.star, stat, from, to: from + STAR_BONUS };
  } catch {
    return null;
  }
}

/** Sem efeitos, com movimento reduzido ou sem DOM completo (testes): não há o que animar. */
function effectsOff(): boolean {
  try {
    return areEffectsDisabled() || shouldReduceMotion();
  } catch {
    return true;
  }
}

export interface PreparedStarBoost {
  /** Tempo (ms) que o golpe deve esperar para a carta ganhar força antes. */
  lead: number;
  play: () => void;
}

/** Captura a posição da carta beneficiada ANTES do motor remover/trocar os slots; `play` dispara o efeito. */
export function prepareStarBoost(game: GameState | null | undefined, attacker: PlayerId, attackerSlot: number, target: number | 'direct'): PreparedStarBoost | null {
  if (typeof document === 'undefined' || effectsOff()) return null;
  const boost = computeStarBoost(game, attacker, attackerSlot, target);
  if (!boost || target === 'direct') return null;
  const owner: PlayerId = boost.side === 'attacker' ? attacker : (attacker === 'player' ? 'opponent' : 'player');
  const slot = boost.side === 'attacker' ? attackerSlot : target;
  const el = document.querySelector<HTMLElement>(`[data-testid="${owner}-monster-${slot}"] .card-wrap`);
  const r = el?.getBoundingClientRect();
  if (!r || !r.width || !r.height) return null;
  const rect = { left: r.left, top: r.top, width: r.width, height: r.height };
  return { lead: STAR_BOOST_LEAD_MS, play: () => playStarBoostOverlay(boost, rect) };
}

/** Atraso extra (ms) que os efeitos ligados ao golpe devem esperar quando há vantagem de estrela. */
export function starBoostLeadFor(game: GameState | null | undefined, attacker: PlayerId, attackerSlot: number, target: number | 'direct'): number {
  if (effectsOff()) return 0;
  return computeStarBoost(game, attacker, attackerSlot, target) ? STAR_BOOST_LEAD_MS : 0;
}

/** Aura dourada, setas subindo e número de ATK/DEF contando sobre a carta. Puramente visual. */
export function playStarBoostOverlay(boost: StarBoost, rect: { left: number; top: number; width: number; height: number }): void {
  if (typeof document === 'undefined') return;
  try {
    const root = document.createElement('div');
    root.className = 'star-boost';
    root.setAttribute('aria-hidden', 'true');
    root.dataset.testid = 'star-boost-fx';
    Object.assign(root.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
    const arrows = Array.from({ length: 7 }, (_, i) => `<i class="star-boost__arrow" style="--i:${i}"></i>`).join('');
    root.innerHTML = `<i class="star-boost__aura"></i><i class="star-boost__ring"></i>${arrows}`
      + `<span class="star-boost__star">${STAR_INFO[boost.star].glyph}</span>`
      + `<b class="star-boost__delta">+${STAR_BONUS}</b>`
      + `<span class="star-boost__stat"><em>${boost.stat}</em> <strong>${boost.from}</strong></span>`;
    document.body.appendChild(root);
    somGuardianStar.tocar();

    const value = root.querySelector('strong');
    const start = performance.now() + 140;
    const span = 520;
    const step = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / span));
      if (value) value.textContent = String(Math.round((boost.from + (boost.to - boost.from) * (1 - Math.pow(1 - p, 3))) / 10) * 10);
      if (p < 1 && root.isConnected) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    window.setTimeout(() => root.remove(), 1900);
  } catch {
    // Efeito visual nunca interrompe o duelo.
  }
}
