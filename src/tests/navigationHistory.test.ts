import { beforeEach, describe, expect, it } from 'vitest';
import {
  forgetAllScreens,
  forgetScreen,
  popHistory,
  pushHistory,
  recallScreenState,
  recallScroll,
  rememberScreenState,
  rememberScroll,
} from '../ui/navigationHistory';

describe('histórico de navegação', () => {
  it('Menu → Editor de Deck: Voltar retorna ao menu', () => {
    const stack = pushHistory<string>([], 'menu');
    expect(popHistory(stack, 'menu')).toEqual({ step: 'menu', stack: [] });
  });

  it('PvP Online → Editor de Deck: Voltar retorna ao PvP e depois ao menu', () => {
    let stack = pushHistory<string>([], 'menu'); // menu → online
    stack = pushHistory(stack, 'online'); // online → deck
    const first = popHistory(stack, 'menu');
    expect(first.step).toBe('online');
    expect(popHistory(first.stack, 'menu').step).toBe('menu');
  });

  it('origem fora das telas retornáveis (ex.: boas-vindas) zera a pilha e volta ao menu', () => {
    const stack = pushHistory<string>(['menu'], 'welcome');
    expect(stack).toEqual([]);
    expect(popHistory(stack, 'menu').step).toBe('menu');
  });

  it('pilha vazia usa o fallback', () => {
    expect(popHistory<string>([], 'menu')).toEqual({ step: 'menu', stack: [] });
  });

  it('não duplica a mesma tela consecutiva', () => {
    expect(pushHistory(['menu'], 'menu')).toEqual(['menu']);
  });
});

describe('memória das telas', () => {
  beforeEach(() => forgetAllScreens());

  it('guarda e devolve o estado de uma tela', () => {
    rememberScreenState('menu', 'selectedOption', 3);
    expect(recallScreenState('menu', 'selectedOption')).toBe(3);
    expect(recallScreenState('online', 'selectedOption')).toBeUndefined();
  });

  it('guarda a rolagem e descarta a posição zerada', () => {
    rememberScroll('free-duel', 'window', { target: 'window', top: 240, left: 0 });
    expect(recallScroll('free-duel')).toHaveLength(1);
    rememberScroll('free-duel', 'window', { target: 'window', top: 0, left: 0 });
    expect(recallScroll('free-duel')).toHaveLength(0);
  });

  it('forgetScreen limpa só a tela indicada (entrada nova começa do zero)', () => {
    rememberScreenState('online', 'name', 'Yugi');
    rememberScreenState('menu', 'selectedOption', 2);
    forgetScreen('online');
    expect(recallScreenState('online', 'name')).toBeUndefined();
    expect(recallScreenState('menu', 'selectedOption')).toBe(2);
  });
});
