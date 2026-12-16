import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { db } from '../data';
import { createGame } from '../engine/gameEngine';
import { redactForSeat } from '../online/protocol';
import { CardView } from '../components/CardView';
import { CardDetail } from '../components/CardDetail';
import { MonsterSlot } from '../components/MonsterSlot';
import { SpellSlot } from '../components/SpellSlot';
import { MonsterActions } from '../components/MonsterActions';
import { mon } from './helpers';

function hiddenView() {
  const state = createGame({ seed: 3, playerDeck: db.starterDeck.cards, opponentDeck: db.starterDeck.cards, duelistId: 1 }).state;
  const monsterId = db.starterDeck.cards.find((id) => db.getCard(id).kind === 'monster') as number;
  state.players.opponent.monsters[0] = { cardId: monsterId, faceDown: true, position: 'defense', equipLevels: 0, curseLevels: 0, equipCardIds: [], hasAttacked: false } as never;
  state.players.opponent.spells[1] = { cardId: db.starterDeck.cards[0], faceDown: true } as never;
  return redactForSeat(state, 'player');
}

function hiddenBattleView(position: 'attack' | 'defense') {
  const state = createGame({ seed: 4, playerDeck: db.starterDeck.cards, opponentDeck: db.starterDeck.cards, duelistId: 1 }).state;
  const monsters = db.cards.filter((card) => card.kind === 'monster').slice(0, 2);
  state.players.player.monsters[0] = mon(monsters[0]!.id);
  state.players.opponent.monsters[0] = mon(monsters[1]!.id, { faceDown: true, position });
  state.active = 'player';
  state.turn = 2;
  state.phase = 'battle';
  return redactForSeat(state, 'player');
}

describe('PvP: cartas ocultas nunca derrubam a Arena', () => {
  it('findCard devolve undefined para id 0 e ids desconhecidos', () => {
    expect(db.findCard(0)).toBeUndefined();
    expect(db.findCard(-1)).toBeUndefined();
    expect(db.findCard(999_999)).toBeUndefined();
    expect(db.findCard(1)?.name).toBe('Blue-eyes White Dragon');
  });

  it('CardView com id 0 mostra o verso', () => {
    expect(renderToStaticMarkup(createElement(CardView, { cardId: 0 }))).toContain('fm-card-back');
  });

  it('CardDetail de monstro oculto não consulta o catálogo', () => {
    const view = hiddenView();
    const monster = view.players.opponent.monsters[0]!;
    const html = renderToStaticMarkup(createElement(CardDetail, { cardId: monster.cardId, game: view, monster, compact: false }));
    expect(html).toContain('Carta oculta');
  });

  it('CardDetail usa os ícones correspondentes sem substituir o modelo da carta', () => {
    const view = createGame({ seed: 8, playerDeck: db.starterDeck.cards, opponentDeck: db.starterDeck.cards, duelistId: 1 }).state;
    const monster = db.cards.find((card) => card.kind === 'monster')!;
    const magic = db.cards.find((card) => card.kind === 'magic')!;
    const monsterHtml = renderToStaticMarkup(createElement(CardDetail, { cardId: monster.id, game: view, monster: mon(monster.id), compact: true }));
    const magicHtml = renderToStaticMarkup(createElement(CardDetail, { cardId: magic.id, game: view, compact: true }));

    expect(monsterHtml).toContain('/card-icons/monster-types/type_');
    expect(monsterHtml).toContain('/card-icons/stats/stat_atk.png');
    expect(monsterHtml).toContain('/card-icons/stats/stat_def.png');
    expect(magicHtml).toContain('/card-icons/attributes/att_spell.png');
    expect(monsterHtml).not.toContain('card-template');
    expect(magicHtml).not.toContain('card-template');
  });

  it('MonsterSlot e SpellSlot do oponente oculto renderizam o verso', () => {
    const view = hiddenView();
    expect(renderToStaticMarkup(createElement(MonsterSlot, { game: view, owner: 'opponent', slot: 0 }))).toContain('fm-card-back');
    expect(renderToStaticMarkup(createElement(SpellSlot, { game: view, owner: 'opponent', slot: 1 }))).toContain('fm-card-back');
  });

  it.each(['attack', 'defense'] as const)('renderiza as ações do jogador sem inspecionar um alvo oculto em %s', (position) => {
    const view = hiddenBattleView(position);
    expect(view.players.opponent.monsters[0]?.cardId).toBe(0);

    const markup = renderToStaticMarkup(createElement(MonsterActions, { game: view, slot: 0, compact: true }));
    const attackButton = markup.match(/<button\b[^>]*aria-label="Atacar"[^>]*>/)?.[0];
    expect(attackButton).toBeDefined();
    expect(attackButton).not.toContain('disabled');
  });
});
