import type { Card, GuardianStarName } from '../types/card';
import type { Terrain } from '../types/field';
import type { Phase, WinReason } from '../types/game';
import * as I from './icons';

export const STAR_INFO: Readonly<Record<GuardianStarName, { pt: string; glyph: string }>> = {
  Sun: { pt: 'Sol', glyph: '☉' },
  Moon: { pt: 'Lua', glyph: '☽' },
  Mercury: { pt: 'Mercúrio', glyph: '☿' },
  Venus: { pt: 'Vênus', glyph: '♀' },
  Mars: { pt: 'Marte', glyph: '♂' },
  Jupiter: { pt: 'Júpiter', glyph: '♃' },
  Saturn: { pt: 'Saturno', glyph: '♄' },
  Uranus: { pt: 'Urano', glyph: '⛢' },
  Neptune: { pt: 'Netuno', glyph: '♆' },
  Pluto: { pt: 'Plutão', glyph: '♇' },
};

export const TERRAIN_PT: Readonly<Record<Terrain, string>> = {
  forest: 'Forest',
  wasteland: 'Wasteland',
  mountain: 'Mountain',
  sogen: 'Sogen',
  umi: 'Umi',
  yami: 'Yami',
};

export const PHASE_PT: Readonly<Record<Phase, string>> = {
  main: 'Fase principal',
  battle: 'Fase de batalha',
  ended: 'Fim de jogo',
};

export const WIN_REASON_PT: Readonly<Record<WinReason, { win: string; lose: string }>> = {
  'life-points': { win: 'Os pontos de vida do oponente chegaram a zero.', lose: 'Seus pontos de vida chegaram a zero.' },
  'deck-out': { win: 'O oponente não tem mais cartas para comprar.', lose: 'Você não tem mais cartas para comprar.' },
  exodia: { win: 'Você reuniu as cinco peças de Exodia!', lose: 'O oponente reuniu as cinco peças de Exodia.' },
};

export const KIND_PT: Readonly<Record<Card['kind'], string>> = {
  monster: 'Monstro',
  magic: 'Magia',
  equip: 'Equipamento',
  ritual: 'Ritual',
  trap: 'Armadilha',
};

type Icon = typeof I.Flame;

const TYPE_ICON: Readonly<Record<string, Icon>> = {
  Dragon: I.Flame,
  Spellcaster: I.Sparkles,
  Zombie: I.Skull,
  Warrior: I.Sword,
  'Beast-Warrior': I.Swords,
  Beast: I.Bone,
  'Winged Beast': I.Bird,
  Fiend: I.Ghost,
  Fairy: I.Sun,
  Insect: I.Bug,
  Dinosaur: I.Bone,
  Reptile: I.Leaf,
  Fish: I.Fish,
  'Sea Serpent': I.Droplets,
  Aqua: I.Droplets,
  Machine: I.Cog,
  Thunder: I.Zap,
  Plant: I.Leaf,
  Pyro: I.Flame,
  Rock: I.Mountain,
};

export function cardIcon(card: Card): Icon {
  if (card.kind === 'magic') return I.Sparkles;
  if (card.kind === 'equip') return I.Shield;
  if (card.kind === 'ritual') return I.Eye;
  if (card.kind === 'trap') return I.Hourglass;
  return TYPE_ICON[card.type] ?? I.Gem;
}

export function attrClass(card: Card): string {
  return card.attribute ? `attr-${card.attribute}` : 'attr-Dark';
}

const ASSET_ROOT = '/card-icons';

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

export function cardTemplatePath(card: Card, fusion = false): string {
  if (fusion) return '/card-templates/fusion.png';
  if (card.kind === 'monster') return '/card-templates/normal-monster.png';
  if (card.kind === 'trap') return '/card-templates/trap.png';
  return '/card-templates/spell.png';
}

export function cardBadgeIconPath(card: Card): string | null {
  if (card.kind === 'monster') {
    return card.attribute ? `${ASSET_ROOT}/attributes/att_${slug(card.attribute)}.png` : null;
  }
  if (card.kind === 'trap') return `${ASSET_ROOT}/attributes/att_trap.png`;
  if (card.kind === 'equip') return `${ASSET_ROOT}/st-types/st_equip.png`;
  if (card.kind === 'ritual') return `${ASSET_ROOT}/st-types/st_ritual.png`;
  return `${ASSET_ROOT}/attributes/att_spell.png`;
}

export function cardMonsterTypeIconPath(card: Card): string | null {
  if (card.kind !== 'monster' || !card.type) return null;
  return `${ASSET_ROOT}/monster-types/type_${slug(card.type)}.png`;
}
