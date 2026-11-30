import { effectiveStats } from './fieldEngine';
import { STAR_BONUS, starAdvantage } from './guardianStars';
import type { MonsterInstance, Terrain } from '../types/field';

/**
 * Resultado de uma batalha (regras da Yugipedia para Forbidden Memories):
 *  - alvo em ATAQUE: o de menor ATK é destruído e seu controlador perde a diferença;
 *    empate destrói os dois;
 *  - alvo em DEFESA: ATK > DEF destrói o defensor (sem dano); ATK <= DEF não destrói
 *    ninguém e o atacante perde (DEF − ATK);
 *  - a estrela guardiã mais forte dá +500 ATK/DEF a quem a possui, durante a batalha.
 */
export interface BattleOutcome {
  attackerValue: number;
  defenderValue: number;
  starWinner: 'attacker' | 'defender' | null;
  attackerDestroyed: boolean;
  defenderDestroyed: boolean;
  /** Dano ao controlador do atacante. */
  damageToAttacker: number;
  /** Dano ao controlador do defensor. */
  damageToDefender: number;
}

export function resolveBattle(attacker: MonsterInstance, defender: MonsterInstance, terrain: Terrain | null): BattleOutcome {
  const a = effectiveStats(attacker, terrain);
  const d = effectiveStats(defender, terrain);
  const starWinner = starAdvantage(attacker.star, defender.star);
  if (starWinner === 'attacker') a.atk += STAR_BONUS;
  if (starWinner === 'defender') {
    d.atk += STAR_BONUS;
    d.def += STAR_BONUS;
  }

  const out: BattleOutcome = {
    attackerValue: a.atk,
    defenderValue: 0,
    starWinner,
    attackerDestroyed: false,
    defenderDestroyed: false,
    damageToAttacker: 0,
    damageToDefender: 0,
  };

  if (defender.position === 'attack') {
    out.defenderValue = d.atk;
    const diff = a.atk - d.atk;
    if (diff > 0) {
      out.defenderDestroyed = true;
      out.damageToDefender = diff;
    } else if (diff < 0) {
      out.attackerDestroyed = true;
      out.damageToAttacker = -diff;
    } else {
      out.attackerDestroyed = true;
      out.defenderDestroyed = true;
    }
  } else {
    out.defenderValue = d.def;
    if (a.atk > d.def) {
      out.defenderDestroyed = true;
    } else {
      out.damageToAttacker = d.def - a.atk;
    }
  }
  return out;
}

/** Dano de um ataque direto (campo adversário vazio): o ATK atual do atacante. */
export function directAttackDamage(attacker: MonsterInstance, terrain: Terrain | null): number {
  return effectiveStats(attacker, terrain).atk;
}
