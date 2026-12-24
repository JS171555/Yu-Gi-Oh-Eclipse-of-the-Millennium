import { afterEach, describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LEGAL_REQUIRED_MESSAGE, useAuthStore } from '../store/authStore';
import { AuthPanel } from '../components/AuthPanel';
import { LegalDocumentView } from '../components/LegalConsent';
import { LEGAL_DOCUMENTS, LEGAL_VERSION, PRIVACY_POLICY, TERMS_OF_USE } from '../legal/legalDocuments';

afterEach(() => { Object.assign(useAuthStore.getInitialState(), { legalAccepted: false }); useAuthStore.setState({ legalAccepted: false, error: null, message: null, authView: 'login', user: null }); });

function checkboxTag(html: string): string {
  const match = /<input[^>]*data-testid="legal-checkbox"[^>]*>/.exec(html);
  if (!match) throw new Error('checkbox não encontrado');
  return match[0];
}

function buttonTag(html: string, label: string): string {
  const match = new RegExp(`<button[^>]*>(?:(?!</button>).)*${label}`, 's').exec(html);
  if (!match) throw new Error(`botão não encontrado: ${label}`);
  return match[0];
}

describe('aceite obrigatório da Política de Privacidade e dos Termos', () => {
  it('a tela de entrada mostra a caixa de aceite desmarcada; e-mail e Google ficam bloqueados e o convidado não', () => {
    const html = renderToStaticMarkup(createElement(AuthPanel, { onGuest: () => undefined }));
    expect(checkboxTag(html)).not.toContain('checked');
    expect(checkboxTag(html)).toContain('required');
    expect(html).toContain('Política de Privacidade');
    expect(html).toContain('Termos e Condições');
    expect(buttonTag(html, 'Entrar com e-mail')).toContain('disabled');
    expect(buttonTag(html, 'Entrar com o Google')).toContain('disabled');
    expect(buttonTag(html, 'Jogar como convidado')).not.toContain('disabled');
  });

  it('com o aceite marcado, o e-mail é liberado', () => {
    // a renderização no servidor lê o estado inicial do zustand
    Object.assign(useAuthStore.getInitialState(), { legalAccepted: true });
    const html = renderToStaticMarkup(createElement(AuthPanel, { onGuest: () => undefined }));
    expect(checkboxTag(html)).toContain('checked');
    expect(buttonTag(html, 'Entrar com e-mail')).not.toContain('disabled');
    // o Google também depende de o Supabase estar configurado, o que não ocorre no ambiente de testes
  });

  it('o painel de conta (fora da entrada) também exige o aceite antes do Google e do envio do formulário', () => {
    const html = renderToStaticMarkup(createElement(AuthPanel));
    expect(checkboxTag(html)).toContain('required');
    expect(buttonTag(html, 'Entrar com o Google')).toContain('disabled');
  });

  it('o store recusa login por e-mail, cadastro e Google sem aceite, mesmo se a interface for contornada', async () => {
    const store = useAuthStore.getState();
    expect(await store.signIn('a@b.co', 'senha123')).toBe(false);
    expect(useAuthStore.getState().error).toBe(LEGAL_REQUIRED_MESSAGE);
    useAuthStore.setState({ error: null });
    expect(await store.signUp('a@b.co', 'senha123')).toBe(false);
    expect(useAuthStore.getState().error).toBe(LEGAL_REQUIRED_MESSAGE);
    useAuthStore.setState({ error: null });
    expect(await store.signInWithGoogle()).toBe(false);
    expect(useAuthStore.getState().error).toBe(LEGAL_REQUIRED_MESSAGE);
  });

  it('marcar o aceite limpa o erro e desmarcar mantém o bloqueio', () => {
    useAuthStore.setState({ error: LEGAL_REQUIRED_MESSAGE });
    useAuthStore.getState().setLegalAccepted(true);
    expect(useAuthStore.getState()).toMatchObject({ legalAccepted: true, error: null });
    useAuthStore.getState().setLegalAccepted(false);
    expect(useAuthStore.getState().legalAccepted).toBe(false);
  });
});

describe('documentos legais', () => {
  it('têm título, introdução, seções numeradas únicas e conteúdo em todas as seções', () => {
    expect(LEGAL_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const doc of Object.values(LEGAL_DOCUMENTS)) {
      expect(doc.sections.length).toBeGreaterThanOrEqual(10);
      expect(new Set(doc.sections.map((s) => s.id)).size).toBe(doc.sections.length);
      for (const section of doc.sections) {
        expect(section.title).toMatch(/^\d+\. /);
        expect(section.body.length).toBeGreaterThan(0);
      }
    }
  });

  it('a Política cobre LGPD, direitos, compartilhamento e menores; os Termos cobrem o aviso de projeto de fãs e a conduta', () => {
    const privacy = JSON.stringify(PRIVACY_POLICY);
    for (const term of ['LGPD', 'ANPD', 'Supabase', 'Google', 'art. 18', 'não vendemos']) expect(privacy.toLowerCase()).toContain(term.toLowerCase());
    const terms = JSON.stringify(TERMS_OF_USE);
    for (const term of ['Konami', 'convidado', 'trapaças', 'Lei aplicável']) expect(terms.toLowerCase()).toContain(term.toLowerCase());
  });

  it('o leitor renderiza todas as seções de cada documento', () => {
    for (const doc of Object.values(LEGAL_DOCUMENTS)) {
      const html = renderToStaticMarkup(createElement(LegalDocumentView, { doc }));
      for (const section of doc.sections) expect(html).toContain(section.title.replace(/&/g, '&amp;'));
    }
  });
});
