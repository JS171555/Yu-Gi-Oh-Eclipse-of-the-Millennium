import { criarSomArquivo } from './sfxArquivo';

/** Cada carta que entra na mão do jogador. */
export const somCartaNaMao = criarSomArquivo('/assets/audio/card-draw.mp3', 0.9);
/** Ao equipar uma carta em um monstro. */
export const somEquipar = criarSomArquivo('/assets/audio/equip-card.mp3', 0.9);
/** Carta com vantagem de Guardian Star ganhando força no campo. */
export const somGuardianStar = criarSomArquivo('/assets/audio/guardian-star.mp3', 0.9);
/** Ataque direto atingindo os Life Points de quem recebe. */
export const somAtaqueDireto = criarSomArquivo('/assets/audio/direct-attack.mp3', 0.9);
/** Ataque de um monstro contra outro monstro em campo. */
export const somAtaque = criarSomArquivo('/assets/audio/attack.mp3', 0.9);
/** Cada raio do Raigeki que atinge uma zona. */
export const somRaioRaigeki = criarSomArquivo('/assets/audio/raigeki-bolt.mp3', 0.8);
/** Cartas se fundindo (clarão da fusão). */
export const somFusao = criarSomArquivo('/assets/audio/fusion.mp3', 0.9);
/** Fusão que falhou. */
export const somFusaoErro = criarSomArquivo('/assets/audio/fusion-error.mp3', 0.9);
/** Equipamento recusado por monstro incompatível. */
export const somEquipRecusado = criarSomArquivo('/assets/audio/equip-refused.mp3', 0.9);
/** Transição (cortina) ao iniciar um evento especial: Iona ou Dartz. */
export const somTransicaoEvento = criarSomArquivo('/assets/audio/event-transition.mp3', 0.9);
/** Ativação de magia (e de terreno): acompanha a carta chegando, o brilho e a saída (arquivo enviado pelo dono do jogo). */
export const somAtivacaoMagia = criarSomArquivo('/assets/audio/spell-activation.mp3', 0.9);
/** Ao passar a fala numa caixa de diálogo. */
export const somDialogo = criarSomArquivo('/assets/audio/dialogue.mp3', 0.9);
/** Transição ao fim de uma conversa. */
export const somTransicao = criarSomArquivo('/assets/audio/transition.mp3', 0.9);
/** Ao tocar numa carta da mão para selecioná-la. */
export const somSelecaoCarta = criarSomArquivo('/assets/audio/card-select.mp3', 0.9);
/** Ao passar o turno (início do turno de quem joga em seguida). */
export const somPassarTurno = criarSomArquivo('/assets/audio/turn-pass.mp3', 0.9);

export function precarregarSonsDoDuelo(): void {
  somCartaNaMao.precarregar();
  somEquipar.precarregar();
  somPassarTurno.precarregar();
  somGuardianStar.precarregar();
  somAtaqueDireto.precarregar();
  somDialogo.precarregar();
  somAtivacaoMagia.precarregar();
  somFusao.precarregar();
  somFusaoErro.precarregar();
  somEquipRecusado.precarregar();
  somRaioRaigeki.precarregar();
  somAtaque.precarregar();
  somTransicao.precarregar();
  somSelecaoCarta.precarregar();
}

/** Mesmo ritmo da animação da mão: a carta `i` entra `i * passo` depois da primeira. */
export const PASSO_COMPRA_S = 0.09;
export const PASSO_DISTRIBUICAO_S = 0.11;
/** Pequeno avanço para o som cair quando a carta já está chegando, não quando começa a animar. */
export const AVANCO_CARTA_S = 0.08;

/** O pico do som de ataque direto está no início do arquivo; o golpe chega ao alvo ~0,69 s depois de sair. */
export const ATRASO_ATAQUE_DIRETO_S = 0.66;
/** O pico do som de ataque entre monstros fica ~0,2 s depois do início; o golpe acerta ~0,25 s depois de lançado. */
export const ATRASO_SOM_ATAQUE_S = 0.05;
