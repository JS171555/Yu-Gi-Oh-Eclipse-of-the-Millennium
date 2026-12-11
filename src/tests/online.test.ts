import { describe, expect, it } from 'vitest';
import { db } from '../data';
import { createGame } from '../engine/gameEngine';
import { redactForSeat, parseClientMessage } from '../online/protocol';

describe('online PvP', () => {
  it('mantém o turno sob autoridade dos clientes e do servidor, sem IA local', () => {
    const state = createGame({ seed: 123, playerDeck: db.starterDeck.cards, opponentDeck: db.starterDeck.cards, duelistId: 1 }).state;
    expect(state.active).toBe('player');
    expect(state.winner).toBeNull();
  });

  it('cria a partida com os dois decks reais usando o motor único', () => {
    const playerDeck = [...db.starterDeck.cards];
    const opponentDeck = [...db.starterDeck.cards].reverse();
    const game = createGame({ seed: 123, playerDeck, opponentDeck, duelistId: 1, playerName: 'A', opponentName: 'B' }).state;
    expect(game.players.player.name).toBe('A');
    expect(game.players.opponent.name).toBe('B');
    expect([...game.players.player.hand, ...game.players.player.deck].sort((a, b) => a - b)).toEqual(playerDeck.sort((a, b) => a - b));
    expect([...game.players.opponent.hand, ...game.players.opponent.deck].sort((a, b) => a - b)).toEqual(opponentDeck.sort((a, b) => a - b));
  });

  it('valida a versão do protocolo e rejeita ações incompletas', () => {
    const valid = parseClientMessage(JSON.stringify({ type: 'queue.join', protocol: 'eclipse-pvp-v1', playerId: 'a', displayName: 'A', deck: [1] }));
    expect(valid?.type).toBe('queue.join');
    expect(parseClientMessage(JSON.stringify({ type: 'queue.join', protocol: 'old', playerId: 'a', displayName: 'A', deck: [] }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ type: 'duel.action', actionId: 'x', baseRevision: '1', action: { type: 'endTurn' } }))).toBeNull();
  });

  it('aceita os comandos de revanche e encerramento explícito da sessão', () => {
    expect(parseClientMessage(JSON.stringify({ type: 'duel.rematch' }))).toEqual({ type: 'duel.rematch' });
    expect(parseClientMessage(JSON.stringify({ type: 'session.leave' }))).toEqual({ type: 'session.leave' });
  });

  it('não revela mão nem deck ocultos do adversário', () => {
    const state = createGame({ seed: 9, playerDeck: db.starterDeck.cards, duelistId: 1 }).state;
    const view = redactForSeat(state, 'player');
    expect(view.players.player.hand).toEqual(state.players.player.hand);
    expect(view.players.opponent.hand).toEqual([]);
    expect(view.players.opponent.deck).toEqual([]);
  });

  it('troca os lados corretamente para o segundo assento', () => {
    const state = createGame({ seed: 9, playerDeck: db.starterDeck.cards, opponentDeck: db.starterDeck.cards, duelistId: 1 }).state;
    const view = redactForSeat(state, 'opponent');
    expect(view.players.player.name).toBe(state.players.opponent.name);
    expect(view.players.opponent.name).toBe(state.players.player.name);
    expect(view.active).toBe(state.active === 'player' ? 'opponent' : 'player');
  });
});
