/**
 * Animação de fala do Dartz (olhos e boca sobre a arte original), adaptada do `dialogo.ts` enviado.
 * As coordenadas de OLHOS/BOCA estão na arte original (1024x1536); a arte do diálogo é um recorte dela,
 * então `RECORTE_DARTZ` converte para o canvas.
 */
import { RostoFalando, type Ponto, type Recorte } from './rostoFalando';

const OLHOS: Ponto[][] = [
  [[463.7, 145.6], [473.7, 146.2], [485, 148.7], [495, 155.2], [496.9, 156.9], [481.2, 157.7], [471.2, 156.5], [466.9, 152.5]],
  [[551.2, 144.4], [541.2, 146.2], [530, 148.7], [520, 153.7], [518.1, 156.9], [531.2, 157.7], [542.5, 156.5], [547.5, 152.5]],
];
const BOCA = { esq: 495.6, dir: 521.1, y: 195.4, abre: 15 };

/** Posição do recorte `dartz-winter.webp` (810x678) dentro da arte original: escala e canto superior esquerdo. */
export const RECORTE_DARTZ: Recorte = { escala: 0.881, origem: [90.25, 0.25] };

export class DartzFalando extends RostoFalando {
  constructor(canvas: HTMLCanvasElement, arte: HTMLImageElement, animar = true) {
    super(canvas, arte, RECORTE_DARTZ, animar, 230);
  }

  protected rosto(pisca: number): void {
    if (pisca > 0.02) OLHOS.forEach((o) => this.palpebra(o, pisca));
    if (this.boca > 0.02) this.sombra(this.boca);
    if (this.boca > 0.06) this.abrirBoca(this.boca);
  }

  private palpebra(o: Ponto[], k: number): void {
    const ctx = this.ctx;
    // contornos de cima e de baixo, com folga para cobrir os cílios originais
    const cima: Ponto[] = [0, 1, 2, 3, 4].map((n) => [o[n][0], o[n][1] - 2.4]);
    const baixo: Ponto[] = [0, 7, 6, 5, 4].map((n) => [o[n][0], o[n][1] + 1.6]);
    const borda: Ponto[] = cima.map(([x, y], n) => [x + (baixo[n][0] - x) * k, y + (baixo[n][1] - y) * k]);

    const pele = ctx.createLinearGradient(0, 143, 0, 160);
    pele.addColorStop(0, '#d99770');
    pele.addColorStop(1, '#f5bf96');
    ctx.fillStyle = pele;
    // arco único entre os cantos, mais fundo quanto mais fechado
    const ini = borda[0], fim = borda[4];
    const em = (t: number, fundo: number): Ponto => [
      ini[0] + (fim[0] - ini[0]) * t,
      ini[1] + (fim[1] - ini[1]) * t - 6 * (1 - k) + fundo * k,
    ];
    const curva = (dy: number) => {
      const c1 = em(0.24, 12.5), c2 = em(0.68, 8.5);
      ctx.bezierCurveTo(c1[0], c1[1] + dy, c2[0], c2[1] + dy, fim[0], fim[1] + dy);
    };
    ctx.beginPath();
    ctx.moveTo(borda[0][0], borda[0][1]);
    curva(0);
    [...cima].reverse().forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.fill();

    ctx.strokeStyle = '#1c0f14';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(borda[0][0], borda[0][1] - 0.6);
    curva(-0.6);
    ctx.stroke();
  }

  /** Apaga a sombra original do lábio e a redesenha descendo junto com a boca. */
  private sombra(k: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(508.3, 202.8);
    ctx.scale(1, 0.42);
    const pele = ctx.createRadialGradient(0, 0, 0, 0, 0, 9);
    pele.addColorStop(0.7, 'rgba(250,198,157,1)');
    pele.addColorStop(1, 'rgba(250,198,157,0)');
    ctx.fillStyle = pele;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const y = 202 + k * 10.6; // sempre logo abaixo da borda inferior da boca
    const w = 5.6 - k * 0.8;
    ctx.fillStyle = 'rgba(176,122,86,0.9)';
    ctx.beginPath();
    ctx.moveTo(508.3 - w, y);
    ctx.quadraticCurveTo(508.3, y + 0.5, 508.3 + w, y);
    ctx.quadraticCurveTo(508.3, y + 4.4, 508.3 - w, y);
    ctx.fill();
  }

  private abrirBoca(k: number): void {
    const ctx = this.ctx;
    const { esq, dir, y, abre } = BOCA;
    const meio = (esq + dir) / 2;
    const a = esq, b = dir, h = k * abre;
    const forma = new Path2D();
    const yA = 194.4, yB = 193.8; // cantos sobre o traço original
    const topo = (p: Path2D, dy: number) => p.bezierCurveTo(502.3, 196.9 + dy, 512.9, 197.0 + dy, b, yB + dy);
    forma.moveTo(a, yA);
    topo(forma, 0);
    // contorno em V suave, acompanhando a linha do queixo
    forma.bezierCurveTo(b - 5, y + h * 0.55, meio + 6.5, y + h, meio, y + h);
    forma.bezierCurveTo(meio - 6.5, y + h, a + 5, y + h * 0.55, a, yA);

    ctx.fillStyle = '#4a141c';
    ctx.fill(forma);
    ctx.save();
    ctx.clip(forma);
    ctx.fillStyle = '#f4ece8'; // dentes
    ctx.strokeStyle = '#f4ece8'; // dentes acompanham a curva
    ctx.lineWidth = 6;
    const dentes = new Path2D();
    dentes.moveTo(a, yA);
    topo(dentes, 0);
    ctx.stroke(dentes);
    ctx.fillStyle = '#c35a5e'; // língua
    ctx.beginPath();
    ctx.ellipse(meio, y + h, 9, h * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#3a1a18';
    ctx.lineWidth = 0.9;
    ctx.stroke(forma);
    // redesenha o traço da boca fechada como lábio superior
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(494.1, 193.8);
    ctx.bezierCurveTo(501, 197.1, 514, 197.3, 523.1, 192.9);
    ctx.stroke();
  }
}
