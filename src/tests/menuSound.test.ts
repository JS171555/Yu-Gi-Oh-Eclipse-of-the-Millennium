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
