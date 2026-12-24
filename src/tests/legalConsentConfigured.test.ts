import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Simula um ambiente com Supabase configurado, para isolar o bloqueio causado só pela falta de aceite.
vi.mock('../lib/supabase', () => ({ isSupabaseConfigured: true, supabase: null }));

import { AuthPanel } from '../components/AuthPanel';
import { useAuthStore } from '../store/authStore';

afterEach(() => { Object.assign(useAuthStore.getInitialState(), { legalAccepted: false }); });

function buttonTag(html: string, label: string): string {
  const match = new RegExp(`<button[^>]*>(?:(?!</button>).)*${label}`, 's').exec(html);
  if (!match) throw new Error(`botão não encontrado: ${label}`);
  return match[0];
}

describe('aceite obrigatório com o Supabase configurado', () => {
  it('sem aceite: e-mail e Google bloqueados; convidado liberado', () => {
    const html = renderToStaticMarkup(createElement(AuthPanel, { onGuest: () => undefined }));
    expect(buttonTag(html, 'Entrar com e-mail')).toContain('disabled');
    expect(buttonTag(html, 'Entrar com o Google')).toContain('disabled');
    expect(buttonTag(html, 'Jogar como convidado')).not.toContain('disabled');
  });

  it('com aceite: e-mail e Google liberados', () => {
    Object.assign(useAuthStore.getInitialState(), { legalAccepted: true });
    const html = renderToStaticMarkup(createElement(AuthPanel, { onGuest: () => undefined }));
    expect(buttonTag(html, 'Entrar com e-mail')).not.toContain('disabled');
    expect(buttonTag(html, 'Entrar com o Google')).not.toContain('disabled');
    expect(buttonTag(html, 'Jogar como convidado')).not.toContain('disabled');
  });
});
