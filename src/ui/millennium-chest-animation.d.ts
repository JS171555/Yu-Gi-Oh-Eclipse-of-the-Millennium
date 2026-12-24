export type ChestAnimationState = 'loading' | 'idle' | 'shaking' | 'burst' | 'floating';

export interface MillenniumChestOptions {
  closedSrc?: string;
  openSrc?: string;
  deckSrc?: string;
  crossOrigin?: '' | 'anonymous' | 'use-credentials' | null;

  /** Largura da base da caixa / largura do canvas (padrão 0.52). */
  chestWidthRatio?: number;
  /** Multiplicador extra de tamanho (padrão 1). */
  chestScale?: number;
  /** Posição vertical da base da caixa, 0–1 (padrão 0.8). */
  groundY?: number;

  /** Segundos de tremor antes da explosão (padrão 2.0). */
  shakeDuration?: number;
  /** Instante da troca fechada→aberta desde a explosão, sob o branco total (padrão 0.14). */
  swapAt?: number;
  /** Quando o deck começa a emergir desde a explosão (padrão 0.45). */
  deckDelay?: number;
  /** Duração da subida do deck (padrão 1.5). */
  riseDuration?: number;

  /**
   * Abertura da caixa aberta, em frações [x, y] do sprite recortado (0,0 = canto superior esquerdo).
   * L/F/R = borda frontal em "V" (esquerda, quina da frente, direita); a luz e o deck são cortados por ela.
   * B/Rb = cantos do fundo da cavidade (brilho interno).
   */
  opening?: {
    L: [number, number]; F: [number, number]; R: [number, number];
    B: [number, number]; Rb: [number, number];
  };
  /** Para onde as laterais do cone de luz apontam, saindo de L e R. */
  beamTop?: { left: [number, number]; right: [number, number] };
  /** Largura do deck relativa à caixa (padrão 0.32). */
  deckWidth?: number;
  /** Distância final entre a borda da caixa e a base do deck, em larguras de caixa (padrão 0.3). */
  deckLift?: number;

  /** Intensidade do clarão de tela inteira; 0 desliga (padrão 0.35). */
  screenFlash?: number;
  groundShadow?: boolean;
  maxParticles?: number;

  onStateChange?: (state: ChestAnimationState) => void;
  /** Chamado quando o deck termina de subir e começa a flutuar. */
  onComplete?: () => void;
  /** Opcional: segura a revelação até a Promise resolver true (o tremor fica no máximo). false/erro cancela e volta ao início. */
  beforeBurst?: () => Promise<boolean>;
  /** Chamado quando beforeBurst cancelou a sequência. */
  onAbort?: () => void;
}

export class MillenniumChestAnimation {
  constructor(canvas: HTMLCanvasElement, options?: MillenniumChestOptions);
  readonly state: ChestAnimationState;
  /** Resolve quando as imagens carregaram e a animação está pronta. */
  readonly ready: Promise<void>;
  /** Equivale a tocar na caixa. Resolve quando o deck termina de subir. */
  play(): Promise<void>;
  /** Reserva faixas do canvas (px CSS) onde a caixa não pode ficar: título em cima e card de ações embaixo. */
  setSafeArea(insets: { top?: number; bottom?: number }): void;
  /** Volta à caixa fechada aguardando toque. */
  reset(): void;
  destroy(): void;
}

export default MillenniumChestAnimation;
