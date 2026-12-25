import { useEffect, useRef } from 'react';
import { DartzFalando } from '../ui/dartzFalando';
import { GuardaFalando } from '../ui/guardaFalando';
import { IonaDemonioFalando, IonaPrincesaFalando } from '../ui/ionaFalando';
import { SimonFalando } from '../ui/simonFalando';
import type { RostoFalando } from '../ui/rostoFalando';

export type Falante = 'dartz' | 'simon' | 'guarda' | 'iona-princesa' | 'iona-demonio';

const FALANTES: Record<Falante, { largura: number; altura: number; criar: (c: HTMLCanvasElement, a: HTMLImageElement, animar: boolean) => RostoFalando }> = {
  dartz: { largura: 810, altura: 678, criar: (c, a, animar) => new DartzFalando(c, a, animar) },
  guarda: { largura: 503, altura: 690, criar: (c, a, animar) => new GuardaFalando(c, a, animar) },
  'iona-princesa': { largura: 1062, altura: 1482, criar: (c, a, animar) => new IonaPrincesaFalando(c, a, animar) },
  'iona-demonio': { largura: 1303, altura: 1207, criar: (c, a, animar) => new IonaDemonioFalando(c, a, animar) },
  simon: { largura: 1280, altura: 1570, criar: (c, a, animar) => new SimonFalando(c, a, animar) },
};

/**
 * Arte do personagem no diálogo, desenhada num canvas para animar só olhos e boca.
 * Ocupa exatamente o mesmo lugar da imagem anterior (mesma classe, mesmas proporções da arte).
 */
export function TalkingCanvas({ falante, src, className, speaking }: { falante: Falante; src: string; className: string; speaking: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<RostoFalando | null>(null);
  const speakingRef = useRef(speaking);
  speakingRef.current = speaking;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let cancelled = false;
    const arte = new Image();
    arte.decoding = 'async';
    arte.onload = () => {
      if (cancelled) return;
      canvas.width = arte.naturalWidth;
      canvas.height = arte.naturalHeight;
      const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const anim = FALANTES[falante].criar(canvas, arte, !reduzido);
      anim.falando = speakingRef.current;
      animRef.current = anim;
    };
    arte.src = src;
    return () => {
      cancelled = true;
      animRef.current?.destruir();
      animRef.current = null;
    };
  }, [falante, src]);

  useEffect(() => {
    if (animRef.current) animRef.current.falando = speaking;
  }, [speaking]);

  const { largura, altura } = FALANTES[falante];
  return <canvas ref={canvasRef} className={className} width={largura} height={altura} aria-hidden="true" />;
}
