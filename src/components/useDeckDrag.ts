import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { somSoltarCarta, tocarSomArrasto } from '../ui/deckDragSound';

export interface DragItem {
  key: string;
  index: number;
  cardId: number;
}

export interface DragGhost {
  cardId: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** O ponteiro está sobre a zona de soltar. */
  over: boolean;
}

interface Options {
  /** Retângulo da zona onde soltar remove a carta (a coleção). */
  getDropRect: () => DOMRect | null;
  onDrop: (item: DragItem) => void;
}

const MOUSE_START_PX = 5;
const TOUCH_CANCEL_PX = 10;
const TOUCH_HOLD_MS = 220;
const DROP_SLACK_PX = 12;

/**
 * Arrastar uma carta do deck até a coleção para removê-la. Funciona com mouse (arrasta ao mover) e com toque
 * (segure ~0,2 s e arraste; mover antes disso continua sendo rolagem). Um toque simples não arrasta: quem usa o
 * hook abre a prévia no `onClick`, consultando `consumeClick()` para ignorar o clique que termina um arrasto.
 */
export function useDeckDrag(options: Options) {
  const [ghost, setGhost] = useState<DragGhost | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const suppressClick = useRef(false);
  const cleanup = useRef<(() => void) | null>(null);

  useEffect(() => () => cleanup.current?.(), []);

  const begin = useCallback((event: ReactPointerEvent<HTMLElement>, item: DragItem) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    cleanup.current?.();

    const rect = event.currentTarget.getBoundingClientRect();
    const touch = event.pointerType !== 'mouse';
    const pointerId = event.pointerId;
    const start = { x: event.clientX, y: event.clientY };
    const grab = { x: start.x - rect.left, y: start.y - rect.top };
    let last = start;
    let active = false;
    let raf = 0;
    let timer = 0;

    const isOver = (x: number, y: number) => {
      const zone = optionsRef.current.getDropRect();
      return !!zone && x >= zone.left - DROP_SLACK_PX && x <= zone.right + DROP_SLACK_PX
        && y >= zone.top - DROP_SLACK_PX && y <= zone.bottom + DROP_SLACK_PX;
    };
    const paint = () => {
      raf = 0;
      // no toque a carta fica acima do dedo, para não ficar escondida embaixo dele
      setGhost({
        cardId: item.cardId,
        x: touch ? last.x - rect.width / 2 : last.x - grab.x,
        y: touch ? last.y - rect.height * 1.25 : last.y - grab.y,
        width: rect.width,
        height: rect.height,
        over: isOver(last.x, last.y),
      });
    };
    const blockScroll = (e: TouchEvent) => { if (active) e.preventDefault(); };
    const activate = () => {
      if (active) return;
      active = true;
      suppressClick.current = true;
      setDraggingKey(item.key);
      tocarSomArrasto();
      window.addEventListener('touchmove', blockScroll, { passive: false });
      try { navigator.vibrate?.(12); } catch { /* sem vibração */ }
      paint();
    };
    const stop = () => {
      window.clearTimeout(timer);
      if (raf) window.cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('touchmove', blockScroll);
      setGhost(null);
      setDraggingKey(null);
      cleanup.current = null;
      // o clique que encerra o arrasto chega logo depois do pointerup
      if (suppressClick.current) window.setTimeout(() => { suppressClick.current = false; }, 60);
    };
    function onMove(e: PointerEvent) {
      if (e.pointerId !== pointerId) return;
      last = { x: e.clientX, y: e.clientY };
      if (!active) {
        const distance = Math.hypot(last.x - start.x, last.y - start.y);
        if (touch) { if (distance > TOUCH_CANCEL_PX) stop(); } else if (distance > MOUSE_START_PX) activate();
        return;
      }
      if (!raf) raf = window.requestAnimationFrame(paint);
    }
    function onUp(e: PointerEvent) {
      if (e.pointerId !== pointerId) return;
      const dropped = active && isOver(e.clientX, e.clientY);
      if (active) somSoltarCarta.tocar();
      stop();
      if (dropped) optionsRef.current.onDrop(item);
    }
    function onCancel(e: PointerEvent) {
      if (e.pointerId === pointerId) stop();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') stop();
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('keydown', onKey);
    if (touch) timer = window.setTimeout(activate, TOUCH_HOLD_MS);
    cleanup.current = stop;
  }, []);

  /** true se o clique atual é o fim de um arrasto e deve ser ignorado. */
  const consumeClick = useCallback(() => {
    if (!suppressClick.current) return false;
    suppressClick.current = false;
    return true;
  }, []);

  return { ghost, draggingKey, begin, consumeClick };
}
