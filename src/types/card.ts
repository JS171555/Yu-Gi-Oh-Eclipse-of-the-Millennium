export type GuardianStarName =
  | 'Sun'
  | 'Moon'
  | 'Mars'
  | 'Mercury'
  | 'Jupiter'
  | 'Venus'
  | 'Saturn'
  | 'Uranus'
  | 'Neptune'
  | 'Pluto';

export type CardKind = 'monster' | 'magic' | 'equip' | 'trap' | 'ritual';

/** Valor bruto do campo "type" do banco original (tipo do monstro ou categoria da carta). */
export type CardType = string;

export interface Card {
  id: number;
  name: string;
  kind: CardKind;
  type: CardType;
  attribute: string | null;
  level: number;
  atk: number;
  def: number;
  /** Duas estrelas guardiãs (apenas monstros). */
  stars: [GuardianStarName, GuardianStarName] | null;
  password: string;
  starchips: number;
  description: string;
}

export interface DuelistInfo {
  id: number;
  name: string;
  /** Quantidade de cartas na mão da IA (mão do jogador é sempre 5). */
  handSize: number;
}

export interface RitualInfo {
  id: number;
  materials: [number, number, number];
  result: number;
}

export type DeckPool = ReadonlyArray<readonly [cardId: number, probability: number]>;

/**
 * Pools de recompensa de Forbidden Memories. O jogo original sorteia a carta
 * de um destes três pools conforme o rank do duelo:
 * - SAPow: S/A POW (vitórias rápidas, agressivas);
 * - SATec: S/A TEC (vitórias técnicas, com magias/fusões);
 * - BCD: B/C/D POW ou TEC (todos os demais ranks).
 */
export type DropPoolKind = 'SAPow' | 'BCD' | 'SATec';

export type DuelistDropPools = Readonly<Record<DropPoolKind, DeckPool>>;
