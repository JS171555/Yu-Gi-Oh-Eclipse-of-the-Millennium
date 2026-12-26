/**
 * Animações de fala da Iona, adaptadas de `iona_normal.ts` (princesa) e `iona_demonio.ts` (forma demoníaca)
 * sobre a base `RostoFalando`. As coordenadas estão na arte de cada forma: `iona-human.webp` (1062x1482)
 * e `iona.webp` (1303x1207), usadas no diálogo sem recorte.
 */
import { RostoFalando, type Ponto, type Recorte } from './rostoFalando';

export const RECORTE_IONA: Recorte = { escala: 1, origem: [0, 0] };

/** Princesa: piscada com cílios e boca presa ao traço do sorriso original. */
export class IonaPrincesaFalando extends RostoFalando {
  constructor(canvas: HTMLCanvasElement, arte: HTMLImageElement, animar = true) {
    super(canvas, arte, RECORTE_IONA, animar, 230);
  }

  protected rosto(pisca: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(425, 260); // grade do rosto ampliado 6x
    ctx.scale(1 / 6, 1 / 6);
    ctx.lineCap = ctx.lineJoin = 'round';
    if (pisca > 0.02) {
      this.olho(pisca);
      ctx.save();
      ctx.translate(1310, 0); // olho direito é o espelho do esquerdo
      ctx.scale(-1, 1);
      this.olho(pisca);
      ctx.restore();
    }
    if (this.boca > 0.05) this.falar(this.boca);
    ctx.restore();
  }

  private olho(k: number): void {
    const ctx = this.ctx;
    const d = (a: number, b: number) => a + (b - a) * k;
    const ye = d(185, 255), yd = d(190, 245), yc = d(45, 350);

    ctx.save();
    // cobre cílios, cantos e a dobra da pálpebra originais
    ctx.clip(new Path2D('M42 196 Q75 150 130 112 Q205 62 320 64 Q440 70 480 130 Q515 180 500 215 Q470 260 455 320 Q415 396 300 394 Q180 398 135 312 Q85 260 42 196 Z'));
    const pele = ctx.createLinearGradient(0, 95, 0, 370);
    pele.addColorStop(0, '#f9bd95');
    pele.addColorStop(1, '#fdc9a2');
    ctx.fillStyle = pele;
    ctx.beginPath();
    ctx.moveTo(40, 40);
    if (k > 0.96) {
      ctx.rect(40, 40, 480, 360);
    } else {
      ctx.lineTo(40, ye);
      ctx.quadraticCurveTo(265, yc, 500, yd);
      ctx.lineTo(500, 40);
    }
    ctx.fill();
    ctx.restore();

    // linha dos cílios, grossa no canto de fora
    ctx.fillStyle = ctx.strokeStyle = '#1a0d10';
    ctx.beginPath();
    ctx.moveTo(48, ye - 4);
    ctx.quadraticCurveTo(255, yc - 34, 468, yd - 4);
    ctx.quadraticCurveTo(255, yc + 36, 88, ye + 30);
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.beginPath(); // tufos dos cílios no canto de fora
    ctx.moveTo(120, ye + 20 * k);
    ctx.quadraticCurveTo(80, ye + 40 * k, 45, ye + 44 * k);
    ctx.moveTo(165, ye + 48 * k);
    ctx.quadraticCurveTo(130, ye + 75 * k, 96, ye + 84 * k);
    ctx.stroke();
  }

  private falar(k: number): void {
    const ctx = this.ctx;
    // cobre o brilho e a sombra do lábio originais
    ctx.fillStyle = '#fdc7a0';
    ctx.beginPath();
    ctx.ellipse(657, 728, 85, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // apaga o traço original e sobe a boca um pouco
    ctx.strokeStyle = '#fdc7a0';
    ctx.lineWidth = 20;
    ctx.stroke(new Path2D('M540 667 C590 697 635 678 657 685 C690 690 735 690 773 662'));
    ctx.translate(0, -13);

    const fundo = 692 + k * 135;
    const boca = new Path2D();
    boca.moveTo(543, 669);
    boca.bezierCurveTo(600, 698, 715, 697, 771, 664);
    boca.bezierCurveTo(752, fundo - k * 45, 710, fundo, 657, fundo);
    boca.bezierCurveTo(604, fundo, 562, fundo - k * 45, 543, 669);
    ctx.fillStyle = '#6d1f2b';
    ctx.fill(boca);
    ctx.save();
    ctx.clip(boca);
    ctx.strokeStyle = '#fff6f2'; // dentes
    ctx.lineWidth = 34;
    ctx.stroke(new Path2D('M543 669 C600 698 715 697 771 664'));
    ctx.fillStyle = '#d86a72'; // língua
    ctx.beginPath();
    ctx.ellipse(657, fundo, 72, k * 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#5a1e20';
    ctx.lineWidth = 6;
    ctx.stroke(boca);
    ctx.strokeStyle = '#1a0d10'; // traço original como lábio superior
    ctx.lineWidth = 9;
    ctx.stroke(new Path2D('M540 667 C590 697 635 678 657 685 C690 690 735 690 773 662'));

    // sombra do lábio inferior acompanha
    ctx.strokeStyle = '#c9785c';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(625, fundo + 30);
    ctx.quadraticCurveTo(657, fundo + 45, 690, fundo + 30);
    ctx.stroke();
  }
}

const ESC = 1303 / 1305; // ajuste da grade para a arte original

// coordenadas no rosto ampliado 8x (canto em 582,185)
const DENTRO: Ponto[] = [[215,640],[290,690],[330,770],[370,810],[400,900],[465,915],[500,990],[575,1010],[650,985],[690,925],[735,915],[765,855],[810,805],[860,720],[940,620]];
// contorno real do queixo (da bochecha direita à esquerda)
const FORA: Ponto[] = [[975,600],[930,720],[880,820],[820,910],[760,1000],[710,1068],[698,1115],[670,1172],[600,1188],[520,1182],[482,1142],[455,1080],[430,1020],[390,970],[350,910],[310,840],[265,760],[215,680],[192,590]];
const PRESAS_DE_CIMA: Ponto[][] = [
  [[305,515],[375,580],[348,665]], [[398,590],[462,600],[448,785],[410,690]],
  [[505,600],[556,600],[535,698]], [[600,600],[650,600],[625,698]],
  [[688,595],[752,585],[712,782]], [[786,570],[835,520],[820,668]],
];
/** Área do queixo na arte iona.webp (px da arte): do lábio de baixo até a curva do queixo, com as laterais da mandíbula. */
const AREA_QUEIXO = { x: 626, y: 308, l: 56, a: 32 };
/** Linha (px da arte) a partir da qual o queixo estica para baixo e quanto ele cresce quando a boca fecha. */
const PIVO_QUEIXO = 322;
const EXTENSAO_QUEIXO = 9;
const CONTORNO_QUEIXO: Ponto[] = ([
  [68, 140], [72, 146], [78, 148.5], [90, 150], [102, 149], [110, 146.5], [114, 142], [118, 138],
  [120, 148], [117, 158], [111, 164], [101, 168], [90, 168], [81, 165], [74, 159], [69, 150],
] as Ponto[]).map(([px, py]) => [px + 560, py + 170]);
const BRASAS: Ponto[] = [[352,245], [806,245]];

/** Altura de um contorno na coluna x. */
function altura(contorno: Ponto[], x: number): number {
  const p = [...contorno].sort((a, b) => a[0] - b[0]);
  if (x <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i];
    if (x <= x1) return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0 || 1);
  }
  return p[p.length - 1][1];
}

/** Iona demônio: parada mostra a arte original; falando, a mandíbula sobe e desce e os olhos brilham. */
export class IonaDemonioFalando extends RostoFalando {
  protected override animacaoContinua = true; // o brilho dos olhos pulsa mesmo sem falar

  private fonte?: ImageData;
  private tela?: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, arte: HTMLImageElement, animar = true) {
    super(canvas, arte, RECORTE_IONA, animar, 230);
  }

  private grade(g: CanvasRenderingContext2D): void {
    g.scale(ESC, ESC);
    g.translate(582, 185);
    g.scale(1 / 8, 1 / 8);
  }

  private caminho(pontos: Ponto[]): Path2D {
    const c = new Path2D();
    pontos.forEach(([x, y]) => c.lineTo(x, y));
    c.closePath();
    return c;
  }

  /** Desenha a arte (no tamanho original) dentro da grade ampliada. */
  private arteNaGrade(g: CanvasRenderingContext2D): void {
    const [ox, oy] = this.recorte.origem;
    g.drawImage(this.arte, (ox / ESC - 582) * 8, (oy / ESC - 185) * 8,
      (this.arte.naturalWidth * 8) / ESC, (this.arte.naturalHeight * 8) / ESC);
  }

  protected rosto(pisca: number): void {
    const ctx = this.ctx;
    ctx.save();
    this.grade(ctx);
    this.bocaDeformada(this.boca); // parada = sorriso original
    this.olhos(pisca);
    ctx.restore();
  }

  /**
   * Deforma a própria arte pixel a pixel: o interior da boca encolhe,
   * a mandíbula sobe inteira e o pescoço estica. Sem recortes nem remendos.
   */
  private bocaDeformada(fecha: number): void {
    if (fecha < 0.02) return;
    const ctx = this.ctx;
    const [ox, oy] = this.recorte.origem;
    const X = 604, Y = 258, L = 104, A = 96; // região do rosto, em pixels da arte

    const tela = (this.tela ??= Object.assign(document.createElement('canvas'), { width: L, height: A }));
    const g = tela.getContext('2d', { willReadFrequently: true })!;
    if (!this.fonte) {
      g.drawImage(this.arte, ox - X, oy - Y);
      this.fonte = g.getImageData(0, 0, L, A);
    }
    const de = this.fonte.data;
    const saida = g.createImageData(L, A);
    const para = saida.data;

    for (let i = 0; i < L; i++) {
      const x = ((X + i + 0.5) / ESC - 582) * 8; // coluna na grade ampliada
      const u = (x - 580) / 390;
      const d = 225 * fecha * Math.pow(Math.max(0, 1 - u * u), 1.3);
      const media = (c: Ponto[]) => (altura(c, x - 45) + altura(c, x) + altura(c, x + 45)) / 3;
      const topo = 600; // gengiva de cima: parada
      const ini = Math.max(topo + 30, media(DENTRO) - 70);
      const fim = Math.max(ini + 20, media(FORA) + 15);
      const ini2 = Math.max(topo + 8, ini - d), fim2 = fim - d;

      for (let j = 0; j < A; j++) {
        const y = ((Y + j + 0.5) / ESC - 185) * 8;
        // para cada pixel de destino, de que altura da arte ele vem
        const v = y <= topo || y >= 1330 ? y
          : y < ini2 ? topo + ((y - topo) * (ini - topo)) / (ini2 - topo)
          : y < fim2 ? y + (ini - ini2)
          : fim + ((y - fim2) * (1330 - fim)) / (1330 - fim2);
        const linha = Math.min(A - 1, Math.max(0, (185 + v / 8) * ESC - Y - 0.5));
        const l0 = Math.floor(linha), l1 = Math.min(A - 1, l0 + 1), f = linha - l0;
        for (let c = 0; c < 4; c++) {
          para[(j * L + i) * 4 + c] = de[(l0 * L + i) * 4 + c] * (1 - f) + de[(l1 * L + i) * 4 + c] * f;
        }
      }
    }
    g.putImageData(saida, 0, 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const k = (ctx.canvas.width / this.arte.naturalWidth) * this.recorte.escala;
    ctx.drawImage(tela, (X - ox) * k, (Y - oy) * k, L * k, A * k);
    ctx.restore();

    this.queixoOriginal(fecha);

    // presas de cima ficam na frente da mandíbula
    for (const presa of PRESAS_DE_CIMA) {
      ctx.save();
      ctx.clip(this.caminho(presa));
      this.arteNaGrade(ctx);
      ctx.restore();
    }
  }

  private queixo?: HTMLCanvasElement;

  /**
   * Toda a área do queixo (do lábio de baixo até a curva do queixo, com as laterais da mandíbula) é recortada da arte
   * original e encaixada, coluna a coluna, por cima da mandíbula deformada: cada coluna sobe exatamente o que a
   * deformação sobe naquela coluna, então o contorno do queixo fica sempre igual ao da arte e sem queixo duplo.
   */
  private queixoOriginal(fecha: number): void {
    const ctx = this.ctx;
    const [ox, oy] = this.recorte.origem;
    const k = (ctx.canvas.width / this.arte.naturalWidth) * this.recorte.escala;
    const { x, y, l, a } = AREA_QUEIXO;
    if (!this.queixo) {
      const c = Object.assign(document.createElement('canvas'), { width: l, height: a });
      const g = c.getContext('2d')!;
      g.beginPath();
      CONTORNO_QUEIXO.forEach(([px, py], i) => (i ? g.lineTo(px - x, py - y) : g.moveTo(px - x, py - y)));
      g.closePath();
      g.clip();
      g.drawImage(this.arte, ox - x, oy - y); // pixels originais só dentro do contorno
      this.queixo = c;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // A parte de cima do recorte fica como está (já encaixa no lábio); só a de baixo estica até a curva do queixo.
    const estica = EXTENSAO_QUEIXO * Math.min(1, fecha * 1.6);
    const corte = PIVO_QUEIXO - y; // linha (no recorte) a partir da qual o queixo estica
    const baixo = a - corte;
    for (let i = 0; i < l; i++) {
      const gx = ((x + i + 0.5) / ESC - 582) * 8; // mesma coluna da deformação da mandíbula
      const u = (gx - 580) / 390;
      const sobe = ((225 * fecha * Math.pow(Math.max(0, 1 - u * u), 1.3)) / 8) * ESC;
      const dx = (x + i - ox) * k;
      ctx.drawImage(this.queixo, i, 0, 1, corte, dx, (y - oy - sobe) * k, k + 0.5, corte * k);
      ctx.drawImage(this.queixo, i, corte, 1, baixo, dx, (PIVO_QUEIXO - oy - sobe) * k, k + 0.5, (baixo + estica) * k);
    }
    ctx.restore();
  }

  private olhos(pisca: number): void {
    const ctx = this.ctx;
    const pulso = 0.5 + 0.5 * Math.sin(performance.now() / 420);
    const forca = (0.28 + pulso * 0.2 + this.boca * 0.3) * (1 - pisca);
    BRASAS.forEach(([x, y], i) => {
      const lado = i ? -1 : 1;
      if (pisca > 0.02) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(0.16 * lado); // olhar inclinado, de raiva
        const olho = new Path2D();
        olho.ellipse(0, 0, 80, 44, 0, 0, Math.PI * 2);
        ctx.clip(olho);
        ctx.fillStyle = '#07100a';
        ctx.fillRect(-90, -60, 180, 15 + 62 * pisca); // pálpebra de cima
        ctx.fillRect(-90, 46 - 44 * pisca, 180, 60); // pálpebra de baixo
        ctx.restore();
      }
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const brilho = ctx.createRadialGradient(x, y, 0, x, y, 130);
      brilho.addColorStop(0, `rgba(255,30,20,${forca})`);
      brilho.addColorStop(1, 'rgba(255,0,0,0)');
      ctx.fillStyle = brilho;
      ctx.fillRect(x - 130, y - 130, 260, 260);
      ctx.restore();
    });
  }
}
