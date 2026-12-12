import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OnlineRecoveryPanel } from '../components/OnlineRecoveryPanel';

describe('recuperação visual da partida PvP', () => {
  it('mostra a falha de conexão, a mensagem de estado e uma saída para o lobby', () => {
    const markup = renderToStaticMarkup(createElement(OnlineRecoveryPanel, {
      status: 'disconnected',
      message: 'Tentando recuperar a partida.',
      onReturn: vi.fn(),
    }));

    expect(markup).toContain('data-testid="online-recovery-panel"');
    expect(markup).not.toContain('fixed inset-0');
    expect(markup).toContain('Conexão interrompida');
    expect(markup).toContain('Tentando recuperar a partida.');
    // Enquanto a reconexão automática tenta, não oferece a saída (que encerraria a partida dos dois).
    expect(markup).not.toContain('Voltar ao lobby PvP');
    expect(markup).toContain('data-testid="online-recovery-wait"');
  });

  it('oferece a saída para o lobby quando a partida não pode mais ser recuperada', () => {
    const markup = renderToStaticMarkup(createElement(OnlineRecoveryPanel, { status: 'error', message: 'A sala expirou', onReturn: vi.fn() }));
    expect(markup).toContain('Voltar ao lobby PvP');
  });
});
