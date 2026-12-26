import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { aoTocarBotaoDoMenu, tocarSomMenu } from '../ui/menuSound';

describe('som dos botões do menu', () => {
  it('não quebra onde não existe áudio (SSR/testes)', () => {
    expect(() => tocarSomMenu()).not.toThrow();
    expect(renderToStaticMarkup(createElement('div'))).toBe('<div></div>');
  });

  it('ignora cliques fora de botões e em botões desabilitados', () => {
    const fora = { closest: () => null } as unknown as Element;
    const desabilitado = { closest: () => ({ disabled: true, getAttribute: () => null }) } as unknown as Element;
    expect(() => aoTocarBotaoDoMenu({ target: fora })).not.toThrow();
    expect(() => aoTocarBotaoDoMenu({ target: desabilitado })).not.toThrow();
    expect(() => aoTocarBotaoDoMenu({ target: null })).not.toThrow();
  });
});

import { somAtaqueDireto, somDialogo, somGuardianStar, somAtaque, somAtivacaoMagia, somTransicaoEvento, somEquipRecusado, somFusao, somFusaoErro, somSelecaoCarta, somTransicao } from '../ui/duelSfx';
import { instalarSomVoltar, somVoltar } from '../ui/backSound';
import { tocarSomApresentacao } from '../ui/duelEntrySound';
import { somCartaNaMao, somEquipar, somPassarTurno } from '../ui/duelSfx';
import { definirMusica, musicaDaTela, resolverAlvo } from '../ui/menuMusic';

describe('som de voltar e música do menu', () => {
  it('não quebram onde não existe áudio ou documento (SSR/testes)', () => {
    expect(() => somVoltar.tocar()).not.toThrow();
    expect(() => somDialogo.tocar()).not.toThrow();
    expect(() => somGuardianStar.tocar()).not.toThrow();
    expect(() => somAtaqueDireto.tocar()).not.toThrow();
    expect(() => somTransicaoEvento.tocar()).not.toThrow();
    expect(() => somAtivacaoMagia.tocar()).not.toThrow();
    expect(() => somFusao.tocar()).not.toThrow();
    expect(() => somFusaoErro.tocar()).not.toThrow();
    expect(() => somEquipRecusado.tocar()).not.toThrow();
    expect(() => somAtaque.tocar()).not.toThrow();
    expect(() => somTransicao.tocar()).not.toThrow();
    expect(() => somSelecaoCarta.tocar()).not.toThrow();
    expect(() => { somCartaNaMao.tocar(0.1); somEquipar.tocar(); somPassarTurno.tocar(); }).not.toThrow();
    expect(() => tocarSomApresentacao()).not.toThrow();
    expect(() => instalarSomVoltar()()).not.toThrow();
    expect(() => definirMusica({ faixa: 'menu', nivel: 'normal' })).not.toThrow();
    expect(() => definirMusica(null)).not.toThrow();
  });
});

describe('música por tela', () => {
  it('menu toca normal; telas de navegação deixam a trilha de fundo; duelo e aberturas ficam em silêncio', () => {
    expect(musicaDaTela('menu', false)).toEqual({ faixa: 'menu', nivel: 'normal' });
    for (const tela of ['settings', 'profile', 'friends', 'deck', 'free-duel']) {
      expect(musicaDaTela(tela, false)).toEqual({ faixa: 'menu', nivel: 'fundo' });
    }
    expect(musicaDaTela('auth', false)).toEqual({ faixa: 'login', nivel: 'normal' });
    expect(resolverAlvo({ faixa: 'login', nivel: 'normal' })).toEqual({ arquivo: '/assets/audio/login-theme.mp3', nivel: 'normal' });
    expect(musicaDaTela('menu', true)).toBeNull();
    expect(musicaDaTela('menu', true, true)).toBeNull();
    expect(musicaDaTela('menu', true, true, true)).toEqual({ faixa: 'duelo-iona', nivel: 'normal' });
    expect(resolverAlvo({ faixa: 'duelo-iona', nivel: 'normal' })).toEqual({ arquivo: '/assets/audio/duelo-iona.mp3', nivel: 'normal' });
    for (const tela of ['splash', 'intro-video', 'simon', 'iona-intro', 'dartz-intro']) expect(musicaDaTela(tela, false)).toBeNull();
  });

  it('shop, online, demo e extra pedem faixa própria; sem arquivo, usam a trilha do menu de fundo', () => {
    expect(musicaDaTela('card-shop', false)?.faixa).toBe('shop');
    expect(musicaDaTela('online', false)?.faixa).toBe('online');
    expect(musicaDaTela('demo-finale', false)?.faixa).toBe('demo');
    expect(musicaDaTela('special-events', false)?.faixa).toBe('extra');
    expect(resolverAlvo({ faixa: 'shop', nivel: 'normal' })).toEqual({ arquivo: '/assets/audio/menu-theme.mp3', nivel: 'fundo' });
    expect(resolverAlvo({ faixa: 'online', nivel: 'normal' })).toEqual({ arquivo: '/assets/audio/menu-theme.mp3', nivel: 'fundo' });
    expect(resolverAlvo({ faixa: 'menu', nivel: 'fundo' })).toEqual({ arquivo: '/assets/audio/menu-theme.mp3', nivel: 'fundo' });
  });
});
