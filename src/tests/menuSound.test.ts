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

import { instalarSomVoltar, tocarSomVoltar } from '../ui/menuSound';
import { iniciarMusicaMenu, pararMusicaMenu } from '../ui/menuMusic';

describe('som de voltar e música do menu', () => {
  it('não quebram onde não existe áudio ou documento (SSR/testes)', () => {
    expect(() => tocarSomVoltar()).not.toThrow();
    expect(() => instalarSomVoltar()()).not.toThrow();
    expect(() => iniciarMusicaMenu()).not.toThrow();
    expect(() => pararMusicaMenu()).not.toThrow();
  });
});
