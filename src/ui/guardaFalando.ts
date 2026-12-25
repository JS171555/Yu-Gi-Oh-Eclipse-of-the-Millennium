/**
 * Animação de fala do Guarda Real (só a boca; os olhos ficam na sombra do lenço), adaptada do `guarda.ts`
 * enviado sobre a base `RostoFalando`. As coordenadas estão na arte `royal-guard.webp` (503x690).
 */
import { RostoFalando, type Recorte } from './rostoFalando';

/** A arte do diálogo do guarda está na mesma escala das coordenadas do rosto. */
export const RECORTE_GUARDA: Recorte = { escala: 1, origem: [0, 0] };

export class GuardaFalando extends RostoFalando {
  constructor(canvas: HTMLCanvasElement, arte: HTMLImageElement, animar = true) {
    super(canvas, arte, RECORTE_GUARDA, animar, 230);
  }

  protected rosto(): void {
    const k = this.boca;
    if (k < 0.05) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(1.006, 1.006);
    ctx.translate(275, 185); // grade do rosto ampliado 16x
    ctx.scale(1 / 16, 1 / 16);
    ctx.lineCap = ctx.lineJoin = 'round';

    // cobre a sombra original do lábio
    ctx.fillStyle = '#a47a57';
    ctx.beginPath();
    ctx.ellipse(405, 462, 120, 55, 0, 0, Math.PI * 2);
    ctx.fill();

    const fundo = 368 + k * 180;
    const boca = new Path2D();
    boca.moveTo(225, 370);
    boca.quadraticCurveTo(400, 355, 575, 372);
    boca.bezierCurveTo(550, fundo - k * 60, 480, fundo, 402, fundo);
    boca.bezierCurveTo(325, fundo, 252, fundo - k * 60, 225, 370);
    ctx.fillStyle = '#3f1a18';
    ctx.fill(boca);
    ctx.save();
    ctx.clip(boca);
    ctx.strokeStyle = '#e9dfd6'; // dentes
    ctx.lineWidth = 62;
    ctx.beginPath();
    ctx.moveTo(225, 370);
    ctx.quadraticCurveTo(400, 355, 575, 372);
    ctx.stroke();
    ctx.fillStyle = '#9c4a47'; // língua
    ctx.beginPath();
    ctx.ellipse(402, fundo, 100, k * 65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#35190f';
    ctx.lineWidth = 17;
    ctx.stroke(boca);
    ctx.beginPath(); // traço original como lábio superior
    ctx.moveTo(210, 372);
    ctx.quadraticCurveTo(400, 353, 590, 376);
    ctx.stroke();

    // sombra do lábio inferior desce junto
    ctx.strokeStyle = '#5a3520';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(345, fundo + 75);
    ctx.quadraticCurveTo(402, fundo + 48, 465, fundo + 75);
    ctx.stroke();
    ctx.restore();
  }
}
