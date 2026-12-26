/**
 * Som de sair/voltar: toca o arquivo enviado (/assets/audio/back.mp3) quando um botão de voltar habilitado recebe o clique.
 */
import { criarSomArquivo } from './sfxArquivo';

export const somVoltar = criarSomArquivo('/assets/audio/back.mp3', 0.9);
export const somFechar = criarSomArquivo('/assets/audio/close.mp3', 0.9);

const SELETOR_VOLTAR = '.screen-return, .btn-menu-return, .auth-back, .online-back, .shop-back, .settings-back, .special-events-screen__back'
const SELETOR_FECHAR = '[aria-label^="Fechar"], .dk-preview__close, .legal-dialog__close, [data-testid="close-action-modal"]';

/** Escuta o app inteiro: qualquer botão de voltar habilitado toca o som de voltar. Devolve a função que desliga. */
export function instalarSomVoltar(): () => void {
  if (typeof document === 'undefined') return () => undefined;
  somVoltar.precarregar();
  somFechar.precarregar();
  const aoClicar = (evento: Event): void => {
    const alvo = evento.target as Element | null;
    const fechar = alvo && typeof alvo.closest === 'function' ? alvo.closest(SELETOR_FECHAR) : null;
    const botao = fechar ?? (alvo && typeof alvo.closest === 'function' ? alvo.closest(SELETOR_VOLTAR) : null);
    if (!botao) return;
    const b = botao as HTMLButtonElement;
    if (b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    (fechar ? somFechar : somVoltar).tocar();
  };
  document.addEventListener('click', aoClicar, true);
  return () => document.removeEventListener('click', aoClicar, true);
}
