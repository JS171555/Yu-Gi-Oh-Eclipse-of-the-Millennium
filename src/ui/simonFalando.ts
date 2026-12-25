/**
 * Animação de fala do Simon Muran (olhos e boca próprios), adaptada do `simon.ts` enviado, sobre a base
 * `RostoFalando`. As coordenadas estão na arte original; `RECORTE_SIMON` diz onde a arte do diálogo
 * (`simon-muran.webp`) está dentro dela.
 */
import { RostoFalando, type Recorte } from './rostoFalando';

/** A arte do diálogo do Simon está na mesma escala da original. */
export const RECORTE_SIMON: Recorte = { escala: 1, origem: [0, 0] };

/** Rosto do Simon Muran: mesma cena, só olhos e boca próprios. */
export class SimonFalando extends RostoFalando {
  constructor(canvas: HTMLCanvasElement, arte: HTMLImageElement, animar = true) {
    // fala mais calma que a do Dartz
    super(canvas, arte, RECORTE_SIMON, animar, 230);
  }

  protected rosto(pisca: number): void {
    const ctx = this.ctx;
    if (this.boca > 0.04) this.falar(this.boca); // antes: usa coordenadas da arte
    ctx.save();
    ctx.translate(490, 355); // grade do rosto ampliado 6x
    ctx.scale(1 / 6, 1 / 6);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (pisca > 0.02) {
      this.olho(pisca, 62, 152, 565, 212, 340);
      this.olho(pisca, 1372, 155, 878, 214, 1100);
    }
    ctx.restore();
  }

  /** (fx,fy) canto de fora, (dx,dy) canto de dentro, mx meio do olho. */
  private olho(k: number, fx: number, fy: number, dx: number, dy: number, mx: number): void {
    const ctx = this.ctx;
    const lado = Math.sign(dx - fx);
    const forma = new Path2D();
    forma.moveTo(fx, fy);
    forma.lineTo(dx, dy);
    forma.bezierCurveTo(dx + 10 * lado, 400, mx + 130 * lado, 512, mx, 510);
    forma.bezierCurveTo(mx - 170 * lado, 505, fx + 8 * lado, 350, fx, fy);

    const pele = ctx.createLinearGradient(0, 160, 0, 510);
    pele.addColorStop(0, '#8a5a42');
    pele.addColorStop(1, '#bd865f');

    // borda da pálpebra: desce do contorno de cima até a linha do olho fechado
    const desce = (a: number, b: number) => a + (b - a) * k;
    const yf = desce(fy, 340), yd = desce(dy, 350), yc = desce((fy + dy) / 2, 460);
    const borda = () => ctx.quadraticCurveTo(mx, yc, dx, yd);

    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = pele;
    ctx.lineWidth = 22;
    if (k > 0.95) {
      ctx.fill(forma);
      ctx.stroke(forma); // apaga o contorno original
    } else {
      ctx.clip(forma);
      ctx.beginPath();
      ctx.moveTo(fx, 100);
      ctx.lineTo(fx, yf);
      borda();
      ctx.lineTo(dx, 100);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = '#130c0c';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(fx, yf);
    borda();
    ctx.stroke();
  }

  private pecaCache?: HTMLCanvasElement;

  /** Peça queixo + barba, recortada uma única vez (4x da área 180x160). */
  private recortar(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = 720;
    c.height = 640;
    const g = c.getContext('2d')!;
    const { escala, origem: [ox, oy] } = this.recorte;
    g.setTransform(4, 0, 0, 4, -520 * 4, -460 * 4);
    g.clip(peca(BARBA));
    // a arte do diálogo pode estar em outra escala que a original: desenha-a nas coordenadas originais
    g.drawImage(this.arte, ox, oy, this.arte.naturalWidth / escala, this.arte.naturalHeight / escala);
    return c;
  }

  /** Recorta queixo + barba inteira e desce a peça; a boca é o vão que se abre. */
  private falar(k: number): void {
    const ctx = this.ctx;
    const D = 34 * k; // quanto a barba desce

    // pele no lugar de onde a peça saiu (grade ampliada 8x)
    ctx.fillStyle = '#bd865f';
    ctx.fill(peca([345,292, 420,250, 505,235, 700,188, 800,212, 965,245, 1060,292, 1135,305,
      1300,310, 1320,500, 1220,660, 1050,730, 850,790, 600,790, 420,730, 230,690, 100,560, 90,330, 200,300]));

    // centro desce inteiro; as pontas laterais ficam presas ao rosto, sem emenda
    const peca_ = (this.pecaCache ??= this.recortar());
    for (let x = 0; x < 180; x++) {
      const t = Math.min(1, Math.min(x + 0.5, 179.5 - x) / 42);
      ctx.drawImage(peca_, x * 4, 0, 4, 640, 520 + x, 460 + D * t * t * (3 - 2 * t), 1.3, 160);
    }

    const meio = 611.7, y = 495;
    const boca = new Path2D();
    boca.moveTo(587, y);
    boca.quadraticCurveTo(meio, y - 3, 637, y);
    boca.bezierCurveTo(635, y + D * 0.8, 626, y + D, meio, y + D);
    boca.bezierCurveTo(597, y + D, 589, y + D * 0.8, 587, y);
    ctx.fillStyle = '#48151a';
    ctx.fill(boca);
    ctx.save();
    ctx.clip(boca);
    ctx.strokeStyle = '#efe7e2'; // dentes
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(587, y);
    ctx.quadraticCurveTo(meio, y - 3, 637, y);
    ctx.stroke();
    ctx.fillStyle = '#b4525a'; // língua
    ctx.beginPath();
    ctx.ellipse(meio, y + D, 16, D * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#1d0f0d';
    ctx.lineWidth = 1.5;
    ctx.stroke(boca);
  }
}

/** Contorno do queixo e da barba: pares x,y sobre o recorte ampliado 8x. */
const BARBA = [
  0,440, 70,420, 130,475, 300,300, 420,268, 470,312, 1000,312, 1060,300, 1290,440, 1340,380, 1440,410,
  1440,745, 1385,785, 1300,850, 1248,897, 1225,875, 1218,920, 1045,992, 950,1092, 933,1055, 882,1066,
  795,1158, 772,1105, 708,1230, 645,1145, 558,1045, 552,1102, 495,1062, 392,932, 346,1024, 245,900,
  262,930, 148,906, 82,822, 70,876, 0,820,
];

function peca(p: number[]): Path2D {
  const forma = new Path2D();
  for (let i = 0; i < p.length; i += 2) forma.lineTo(520 + p[i] / 8, 460 + p[i + 1] / 8);
  forma.closePath();
  return forma;
}
