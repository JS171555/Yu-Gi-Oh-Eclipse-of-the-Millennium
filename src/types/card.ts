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
