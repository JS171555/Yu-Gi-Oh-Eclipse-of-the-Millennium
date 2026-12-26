import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { somRaioRaigeki } from '../ui/duelSfx';
import type { PlayerId } from '../types/player';
import {
  DESIGN_TARGET_SPACING,
  RaigekiLightning,
  STRIKE_DELAY_MS,
  STRIKE_DURATION_MS,
  STRIKE_INTERVAL_MS,
} from './raigekiLightning';

interface Props {
  targetOwner: PlayerId;
  onComplete: () => void;
}

const SLOT_COUNT = 5;
const DESIGN_HEIGHT = 1001;
const DESKTOP_LIGHTNING_SCALE = 0.75;
const TOTAL_DURATION_MS = STRIKE_DELAY_MS + STRIKE_INTERVAL_MS * (SLOT_COUNT - 1) + STRIKE_DURATION_MS + 300;
const RIGHT_TO_LEFT_SLOTS = [1, 2, 3, 4, 5] as const;
const LEFT_TO_RIGHT_SLOTS = [1, 2, 3, 4, 5] as const;

/** Um raio por zona de monstro, um de cada vez. */
export function RaigekiLightningEffect({ targetOwner, onComplete }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onCompleteRef = useRef(onComplete);
  const slotOrder = targetOwner === 'player' ? LEFT_TO_RIGHT_SLOTS : RIGHT_TO_LEFT_SLOTS;

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    // O fim é controlado por timer para o duelo não travar se a aba parar de desenhar.
    const timeout = window.setTimeout(() => onCompleteRef.current(), reducedMotion ? 0 : TOTAL_DURATION_MS);
    let lightning: RaigekiLightning | null = null;

    // A fileira de monstros define o centro de cada zona de invocação atingida.
    const targetRow = document.querySelector<HTMLElement>(`.field-side--${targetOwner} .field-row--monsters`);
    if (!reducedMotion && targetRow && canvasRef.current) {
      const rect = targetRow.getBoundingClientRect();
      const gap = Math.min(window.innerWidth * 0.014, 8);
      const slotWidth = (rect.width - gap * (SLOT_COUNT - 1)) / SLOT_COUNT;
      const targetSlots = Array.from(targetRow.children).filter(
        (child): child is HTMLElement => child instanceof HTMLElement && child.classList.contains('slot'),
      );
      // A mesma escala uniforme preserva a proporção original do raio no desktop;
      // o startY negativo permite que a queda ultrapasse o topo do viewport.
      const baseScale = (slotWidth + gap) / DESIGN_TARGET_SPACING;
      const scale = baseScale * (
        window.matchMedia?.('(min-width: 768px)').matches ? DESKTOP_LIGHTNING_SCALE : 1
      );
      if (scale > 0) {
        const board = targetRow.closest<HTMLElement>('.duel-board-surface');
        // Mantém o design original, mas amplia a área de composição quando
        // a tela é mais alta, para o escurecimento nunca terminar antes do
        // fundo do viewport (mobile, desktop ou fullscreen).
        const physicalCanvasHeight = Math.max(window.innerHeight, DESIGN_HEIGHT * scale);
        const logicalCanvasHeight = physicalCanvasHeight / scale;
        canvasRef.current.style.height = `${physicalCanvasHeight}px`;
        lightning = new RaigekiLightning(canvasRef.current, {
          width: window.innerWidth / scale,
          height: logicalCanvasHeight,
          scale,
          targets: slotOrder.map((slot) => ({
            x: ((targetSlots[slot - 1]?.getBoundingClientRect().left ?? (rect.left + (slot - 1) * (slotWidth + gap)))
              + (targetSlots[slot - 1]?.getBoundingClientRect().width ?? slotWidth) / 2) / scale,
            y: ((targetSlots[slot - 1]?.getBoundingClientRect().top ?? rect.top)
              + (targetSlots[slot - 1]?.getBoundingClientRect().height ?? rect.height) / 2) / scale,
          })),
          onStrike: () => { somRaioRaigeki.tocar(); board?.animate?.(
            [
              { transform: 'translate(0,0)' },
              { transform: 'translate(-6px,4px)' },
              { transform: 'translate(5px,-4px)' },
              { transform: 'translate(-3px,2px)' },
              { transform: 'translate(0,0)' },
            ],
            { duration: 220, composite: 'add' },
          ); },
        });
        lightning.play();
      }
    }

    return () => {
      window.clearTimeout(timeout);
      lightning?.stop();
      if (canvasRef.current) canvasRef.current.style.height = '';
    };
  }, [targetOwner, slotOrder]);

  const overlay = (
    <div
      className="raigeki-lightning-overlay"
      aria-hidden="true"
      data-testid="raigeki-lightning-effect"
      data-target-owner={targetOwner}
      data-target-row="monsters"
      data-slot-order={slotOrder.join(',')}
      data-total-duration-ms={TOTAL_DURATION_MS}
    >
      <canvas ref={canvasRef} data-testid="raigeki-lightning-canvas" />
    </div>
  );

  return typeof document === 'undefined' ? overlay : createPortal(overlay, document.body);
}
