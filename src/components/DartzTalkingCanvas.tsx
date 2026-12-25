import { useEffect, useRef } from 'react';
import { DartzFalando } from '../ui/dartzFalando';

/**
 * Arte do Dartz no diálogo, desenhada num canvas para animar só olhos e boca.
 * Ocupa exatamente o mesmo lugar da imagem anterior (mesma classe, mesmas proporções 810x678).
 */
export function DartzTalkingCanvas({ src, className, speaking }: { src: string; className: string; speaking: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<DartzFalando | null>(null);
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
      const anim = new DartzFalando(canvas, arte, !reduzido);
      anim.falando = speakingRef.current;
      animRef.current = anim;
    };
    arte.src = src;
    return () => {
      cancelled = true;
      animRef.current?.destruir();
      animRef.current = null;
    };
  }, [src]);

  useEffect(() => {
    if (animRef.current) animRef.current.falando = speaking;
  }, [speaking]);

  return <canvas ref={canvasRef} className={className} width={810} height={678} aria-hidden="true" />;
}
