import { db } from '../data';
import type { Card } from '../types/card';
import type { Terrain } from '../types/field';

/**
 * Efeitos de cartas não-monstro suportados.
 *
 * Política: só entra aqui o que é inequívoco no texto original de cada carta
 * (campo `description` do banco do jogo) ou nas regras documentadas. O que não
 * tem comportamento confirmado fica em UNSUPPORTED e nunca é colocado em decks.
 */
export type MagicEffect =
  | { kind: 'damage'; amount: number }
  | { kind: 'heal'; amount: number }
  | { kind: 'raigeki' }
  | { kind: 'dark-hole' }
  | { kind: 'destroy-type'; types: readonly string[]; side: 'opponent' | 'both' }
  | { kind: 'destroy-atk-min'; min: number }
  | { kind: 'terrain'; terrain: Terrain }
  | { kind: 'stop-defense' }
  | { kind: 'swords' }
  | { kind: 'reveal-all' }
  | { kind: 'feather-duster' }
  | { kind: 'shadow-spell' }
  | { kind: 'cursebreaker' };

export type TrapEffect =
  | { kind: 'destroy-attacker'; maxAtk?: number }
  | { kind: 'cancel-attack' }
  | { kind: 'reflect-damage' }
  | { kind: 'reverse-heal' }
  | { kind: 'reverse-equip' };

export const SWORDS_CARD_ID = 348;
export const SWORDS_TURNS = 3;

export const MAGIC_EFFECTS: Readonly<Record<number, MagicEffect>> = {
  320: { kind: 'stop-defense' },
  329: { kind: 'destroy-type', types: ['Dragon'], side: 'opponent' },
  330: { kind: 'terrain', terrain: 'forest' },
  331: { kind: 'terrain', terrain: 'wasteland' },
  332: { kind: 'terrain', terrain: 'mountain' },
  333: { kind: 'terrain', terrain: 'sogen' },
  334: { kind: 'terrain', terrain: 'umi' },
  335: { kind: 'terrain', terrain: 'yami' },
  336: { kind: 'dark-hole' },
  337: { kind: 'raigeki' },
  338: { kind: 'heal', amount: 200 },
  339: { kind: 'heal', amount: 500 },
  340: { kind: 'heal', amount: 1000 },
  341: { kind: 'heal', amount: 2000 },
  342: { kind: 'heal', amount: 5000 },
  343: { kind: 'damage', amount: 50 },
  344: { kind: 'damage', amount: 100 },
  345: { kind: 'damage', amount: 200 },
  346: { kind: 'damage', amount: 500 },
  347: { kind: 'damage', amount: 1000 },
  348: { kind: 'swords' },
  350: { kind: 'reveal-all' },
  653: { kind: 'destroy-type', types: ['Warrior'], side: 'opponent' },
  655: { kind: 'cursebreaker' },
  // "Eliminates all Zombie creatures": o texto não diz "opponent", então vale para os dois lados.
  656: { kind: 'destroy-type', types: ['Zombie'], side: 'both' },
  660: { kind: 'destroy-type', types: ['Machine'], side: 'opponent' },
  661: { kind: 'destroy-atk-min', min: 1500 },
  662: { kind: 'destroy-type', types: ['Insect'], side: 'opponent' },
  663: { kind: 'destroy-type', types: ['Rock'], side: 'opponent' },
  664: { kind: 'destroy-type', types: ['Fish'], side: 'opponent' },
  669: { kind: 'shadow-spell' },
  672: { kind: 'feather-duster' },
};

/** Valor de cada "nível" de equipamento/maldição em ATK e DEF. Fonte: Yugipedia (regras). */
export const LEVEL_POINTS = 500;

/** Níveis concedidos por equip. Padrão 1; Megamorph diz "2 levels" no texto original. */
export const EQUIP_LEVELS: Readonly<Record<number, number>> = { 657: 2 };
export const DEFAULT_EQUIP_LEVELS = 1;

/** Efeitos documentados das dez Armadilhas de Forbidden Memories. */
export const TRAP_EFFECTS: Readonly<Record<number, TrapEffect>> = {
  681: { kind: 'destroy-attacker', maxAtk: 500 },
  682: { kind: 'destroy-attacker', maxAtk: 1000 },
  683: { kind: 'destroy-attacker', maxAtk: 1500 },
  684: { kind: 'destroy-attacker', maxAtk: 2000 },
  685: { kind: 'destroy-attacker', maxAtk: 3000 },
  686: { kind: 'destroy-attacker' },
  687: { kind: 'reflect-damage' },
  688: { kind: 'reverse-heal' },
  689: { kind: 'reverse-equip' },
  690: { kind: 'cancel-attack' },
};
export const REVERSE_TRAP_ID = 689;

/** Cartas cujo comportamento exato não está documentado o bastante — não implementadas. */
export const UNSUPPORTED: Readonly<Record<number, string>> = {
  318: 'Elegant Egotist: cria cópias de Harpie Lady (efeito especial)',
  349: 'Spellbinding Circle: o texto não informa a redução',
  651: 'Kunai with Chain: efeito combinado de duas cartas',
  652: 'Magical Labyrinth: efeito específico do Labyrinth Wall',
  654: 'Salamandra: efeito específico',
  658: 'Metalmorph: converte o tipo do monstro',
  668: 'Bright Castle: bônus global sem valor documentado',
};

export function isTrap(card: Card): boolean {
  return card.kind === 'trap';
}

/** A carta tem comportamento implementado e pode entrar em decks/mãos do jogo? */
export function isSupported(card: Card): boolean {
  switch (card.kind) {
    case 'monster':
      return true;
    case 'magic':
      return card.id in MAGIC_EFFECTS;
    case 'equip':
      return !(card.id in UNSUPPORTED);
    case 'ritual': {
      const r = db.getRitual(card.id);
      return r !== null;
    }
    case 'trap':
      return card.id in TRAP_EFFECTS;
  }
}

export function equipLevelsOf(equipId: number): number {
  return EQUIP_LEVELS[equipId] ?? DEFAULT_EQUIP_LEVELS;
}

export const EXODIA_PIECES: readonly number[] = [17, 18, 19, 20, 21];

/** Tipos beneficiados/prejudicados por terreno (conforme os textos originais das cartas). */
export const TERRAIN_TYPES: Readonly<Record<Terrain, { boost: readonly string[]; penalty: readonly string[] }>> = {
  forest: { boost: ['Beast-Warrior', 'Insect', 'Plant', 'Beast'], penalty: [] },
  wasteland: { boost: ['Zombie', 'Dinosaur', 'Rock'], penalty: [] },
  mountain: { boost: ['Dragon', 'Winged Beast', 'Thunder'], penalty: [] },
  sogen: { boost: ['Warrior', 'Beast-Warrior'], penalty: [] },
  umi: { boost: ['Aqua', 'Thunder'], penalty: ['Machine', 'Pyro'] },
  yami: { boost: ['Spellcaster', 'Fiend'], penalty: ['Fairy'] },
};

export const TERRAIN_POINTS = 500;
