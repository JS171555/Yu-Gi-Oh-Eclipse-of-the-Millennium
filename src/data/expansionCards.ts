import type { Card } from '../types/card';

/**
 * Cartas de expansão: ids a partir de 723, fora do catálogo original de 722 cartas (cards.json, gerado
 * por scripts/build-data.mjs). O catálogo original NÃO é alterado; `db.getCard/findCard` consultam as duas listas.
 * Estas cartas não entram na loja nem nos pools de drop: são entregues apenas por eventos específicos.
 */
export const SANTA_CLAWS_ID = 723;

export const EXPANSION_CARDS: readonly Card[] = [
  {
    id: SANTA_CLAWS_ID,
    name: 'Santa Claws',
    kind: 'monster',
    type: 'Fiend',
    attribute: 'Light',
    level: 6,
    atk: 1200,
    def: 2500,
    // O pedido não define as Estrelas Guardiãs, mas todo monstro precisa de duas: Lua + Vênus (fácil de trocar aqui).
    stars: ['Moon', 'Venus'],
    password: '46565218',
    starchips: 0, // sem custo em Starchips (não existe no jogo original)
    description: 'An exclusive Christmas gift for players of Yu-Gi-Oh! Eclipse of the Millennium.',
  },
];
