/**
 * Base da animação de fala dos diálogos (adaptada do `CenaDialogo` enviado): laço de animação, piscada e
 * ciclo de abrir/fechar a boca. Cada personagem herda e desenha só o próprio rosto em `rosto()`.
 * O texto, o avanço e a digitação continuam sendo do SimonIntro, que informa em `falando` quando a boca mexe.
 * As coordenadas do rosto são as da arte original; `recorte` diz onde a arte usada no diálogo está dentro
 * dela (escala = pixels da arte por pixel original; origem = canto superior esquerdo do recorte, em px originais).
 */
export type Ponto = [number, number];
export type Recorte = { escala: number; origem: Ponto };

export abstract class RostoFalando {
  /** Defina como true enquanto o personagem estiver falando (texto sendo digitado). */
  falando = false;

  protected ctx: CanvasRenderingContext2D;
  protected boca = 0;
  private fase = 0;
  private piscaEm = 1500;
  private antes = 0;
  private sujo = true; // há algo desenhado por cima da arte que precisa ser limpo
  private raf = 0;
  private parado = false;
  /** Personagens com brilho que pulsa sozinho (ex.: olhos da Iona demônio) redesenham a cada quadro. */
  protected animacaoContinua = false;

  constructor(
    protected canvas: HTMLCanvasElement,
    protected arte: HTMLImageElement,
    protected recorte: Recorte,
    animar = true,
    /** ms por abre e fecha da boca */
    private ciclo = 170,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.desenhar(0);
    this.sujo = false;
    if (animar) this.raf = requestAnimationFrame(this.quadro);
  }

  destruir(): void {
    this.parado = true;
    cancelAnimationFrame(this.raf);
  }

  /** Desenha o rosto animado por cima da arte, já em coordenadas da arte original. */
  protected abstract rosto(pisca: number): void;

  private quadro = (t: number): void => {
    if (this.parado) return;
    const dt = this.antes ? Math.min(t - this.antes, 50) : 16;
    this.antes = t;

    // ciclo fixo: sempre vai até a abertura máxima e volta a fechar
    if (this.falando || this.fase > 0) {
      this.fase += dt / this.ciclo;
      if (this.fase >= 1) this.fase = this.falando ? this.fase % 1 : 0;
    }
    this.boca = Math.min(1, Math.sin(Math.PI * this.fase) * 1.25);

    // piscada: fecha rápido, abre um pouco mais devagar
    let pisca = 0;
    const p = t - this.piscaEm;
    if (p >= 0) {
      pisca = p < 40 ? p / 40 : p < 110 ? 1 : Math.max(0, 1 - (p - 110) / 70);
      if (p > 180) this.piscaEm = t + (Math.random() < 0.15 ? 120 : 2200 + Math.random() * 2800);
    }

    // parado e limpo: não redesenha (poupa bateria)
    const animando = pisca > 0.02 || this.boca > 0.02 || this.animacaoContinua;
    if (animando || this.sujo) {
      this.desenhar(pisca);
      this.sujo = animando;
    }
    this.raf = requestAnimationFrame(this.quadro);
  };

  private desenhar(pisca: number): void {
    const { ctx, canvas, arte } = this;
    const { escala, origem } = this.recorte;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(arte, 0, 0, canvas.width, canvas.height);
    // coordenadas da arte original -> pixels do canvas
    const k = (canvas.width / arte.naturalWidth) * escala;
    ctx.setTransform(k, 0, 0, k, -origem[0] * k, -origem[1] * k);
    ctx.lineCap = 'round';
    this.rosto(pisca);
  }
}
