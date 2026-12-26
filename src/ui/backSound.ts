/**
 * Som de sair/voltar: toca o arquivo enviado (/assets/audio/back.mp3) quando um botão de voltar habilitado recebe o clique.
 */
import { criarSomArquivo } from './sfxArquivo';

export const somVoltar = criarSomArquivo('/assets/audio/back.mp3', 0.9);

const SELETOR_VOLTAR = '.screen-return, .btn-menu-return, .auth-back, .online-back, .shop-back, .settings-back, .special-events-screen__back, .cancel-attack-button, [aria-label="Fechar"], [aria-label="Fechar detalhes"], [aria-label="Fechar aviso"]';

/** Escuta o app inteiro: qualquer botão de voltar habilitado toca o som de voltar. Devolve a função que desliga. */
export function instalarSomVoltar(): () => void {
  if (typeof document === 'undefined') return () => undefined;
  somVoltar.precarregar();
  const aoClicar = (evento: Event): void => {
    const alvo = evento.target as Element | null;
    const botao = alvo && typeof alvo.closest === 'function' ? alvo.closest(SELETOR_VOLTAR) : null;
    if (!botao) return;
    const b = botao as HTMLButtonElement;
    if (b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    somVoltar.tocar();
  };
  document.addEventListener('click', aoClicar, true);
  return () => document.removeEventListener('click', aoClicar, true);
}
