import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { db } from '../data';
import { createGame } from '../engine/gameEngine';
import { redactForSeat } from '../online/protocol';
import { SpellSlot } from '../components/SpellSlot';

describe('PvP: carta oculta do oponente', () => {
  it('renderiza a magia/armadilha baixada do oponente (cardId 0 após redação) sem derrubar a Arena', () => {
    const state = createGame({ seed: 7, playerDeck: db.starterDeck.cards, opponentDeck: db.starterDeck.cards, duelistId: 1 }).state;
    const spellId = db.starterDeck.cards[0];
    state.players.opponent.spells[0] = { cardId: spellId, faceDown: true } as never;
    const view = redactForSeat(state, 'player');
    expect(view.players.opponent.spells[0]?.cardId).toBe(0);
    const html = renderToStaticMarkup(createElement(SpellSlot, { game: view, owner: 'opponent', slot: 0 }));
    expect(html).toContain('Carta virada para baixo');
    expect(html).toContain('fm-card-back');
  });
});

describe('PvP: equipamento em monstro oculto do oponente', () => {
  it('narra o evento sem consultar o catálogo com cardId 0 (evita tela preta)', async () => {
    const { describeEvents } = await import('../ui/eventFx');
    const state = createGame({ seed: 7, playerDeck: db.starterDeck.cards, opponentDeck: db.starterDeck.cards, duelistId: 1 }).state;
    const monsterId = db.starterDeck.cards.find((id) => db.getCard(id).kind === 'monster') as number;
    const equipId = [...Array(800).keys()].find((id) => { try { return db.getCard(id).kind === 'equip'; } catch { return false; } }) as number;
    state.players.opponent.monsters[0] = { cardId: monsterId, faceDown: true, position: 'defense', equipLevels: 1, curseLevels: 0, equipCardIds: [equipId], hasAttacked: false } as never;
    const view = redactForSeat(state, 'player');
    expect(view.players.opponent.monsters[0]?.cardId).toBe(0);
    const lines = describeEvents([{ type: 'equip', player: 'opponent', slot: 0, equipId } as never], view, view);
    expect(lines[0]).toContain('um monstro oculto');
  });
});
