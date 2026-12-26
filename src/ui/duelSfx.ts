import { criarSomArquivo } from './sfxArquivo';

/** Cada carta que entra na mão do jogador. */
export const somCartaNaMao = criarSomArquivo('/assets/audio/card-draw.mp3', 0.9);
/** Ao equipar uma carta em um monstro. */
export const somEquipar = criarSomArquivo('/assets/audio/equip-card.mp3', 0.9);
/** Ao passar o turno (início do turno de quem joga em seguida). */
export const somPassarTurno = criarSomArquivo('/assets/audio/turn-pass.mp3', 0.9);

export function precarregarSonsDoDuelo(): void {
  somCartaNaMao.precarregar();
  somEquipar.precarregar();
  somPassarTurno.precarregar();
}

/** Mesmo ritmo da animação da mão: a carta `i` entra `i * passo` depois da primeira. */
export const PASSO_COMPRA_S = 0.09;
export const PASSO_DISTRIBUICAO_S = 0.11;
/** Pequeno avanço para o som cair quando a carta já está chegando, não quando começa a animar. */
export const AVANCO_CARTA_S = 0.08;
