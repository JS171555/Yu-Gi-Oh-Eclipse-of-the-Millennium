import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { db } from '../data';
import { shouldReduceMotion } from '../store/settingsStore';
import { CardView } from './CardView';
import '../online-waiting.css';

/** Pontos (em %) ao redor do texto central onde as cartas aparecem. */
const SLOTS: readonly [number, number][] = [
  [14, 14], [50, 8], [86, 15], [30, 27], [72, 29], [9, 43], [91, 47],
  [14, 69], [50, 83], [86, 71], [31, 86], [70, 87], [11, 83], [89, 85],
];
const MAX_VISIBLE = 6;
const SPAWN_EVERY_MS = 750;
const IDLE_LIFETIME_MS = 7000;
const REVEAL_MS = 1150;
const LEAVE_MS = 520;
const SPARKS = Array.from({ length: 12 }, (_, index) => ({ '--a': `${index * 30 + (index % 2 ? 9 : 0)}deg`, '--d': `${44 + (index % 3) * 14}px` }) as CSSProperties);

type Phase = 'down' | 'up' | 'leaving';

function shuffled(ids: number[]): number[] {
  const list = [...ids];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j]!, list[i]!];
  }
  return list;
}

function WaitingCard({ cardId, slot, tilt, onDone }: { cardId: number; slot: number; tilt: number; onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('down');
  const phaseRef = useRef<Phase>('down');
  const timers = useRef<number[]>([]);
  const move = (next: Phase) => { phaseRef.current = next; setPhase(next); };
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  const leave = useCallback(() => {
    move('leaving');
    later(onDone, shouldReduceMotion() ? 0 : LEAVE_MS);
  }, [onDone]);

  useEffect(() => {
    const list = timers.current;
    // Carta ignorada some sozinha, para sempre haver novas surgindo.
    later(() => { if (phaseRef.current === 'down') leave(); }, IDLE_LIFETIME_MS);
    return () => { list.forEach((id) => window.clearTimeout(id)); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reveal = (event: PointerEvent) => {
    event.preventDefault();
    if (phaseRef.current !== 'down') return;
    move('up');
    later(leave, REVEAL_MS);
  };

  const [x, y] = SLOTS[slot]!;
  return (
    <div className={`wait-card is-${phase}`} style={{ left: `${x}%`, top: `${y}%`, '--tilt': `${tilt}deg`, '--bob': `${(slot % 5) * -0.7}s` } as CSSProperties} onPointerDown={reveal} role="presentation">
      <div className="wait-card__float">
        <div className="wait-card__inner">
          <div className="wait-card__back" />
          <div className="wait-card__face shop-dialog__art"><CardView cardId={cardId} showLevelStars /></div>
        </div>
        {phase !== 'down' ? <span className="wait-card__sparks" aria-hidden="true">{SPARKS.map((style, index) => <i key={index} style={style} />)}</span> : null}
      </div>
    </div>
  );
}

/**
 * Passatempo da espera pelo servidor: cartas viradas para baixo surgem pela tela; ao tocar, a carta gira,
 * mostra a face de uma carta do jogo, brilha e some, e novas continuam surgindo.
 */
export function OnlineWaitingCards() {
  const [cards, setCards] = useState<{ key: number; cardId: number; slot: number }[]>([]);
  const bag = useRef<number[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    const spawn = () => {
      setCards((current) => {
        if (current.length >= MAX_VISIBLE) return current;
        const used = new Set(current.map((card) => card.slot));
        const free = SLOTS.map((_, index) => index).filter((index) => !used.has(index));
        if (free.length === 0) return current;
        if (bag.current.length === 0) bag.current = shuffled(db.cards.map((card) => card.id));
        const cardId = bag.current.pop()!;
        counter.current += 1;
        return [...current, { key: counter.current, cardId, slot: free[Math.floor(Math.random() * free.length)]! }];
      });
    };
    spawn();
    const timer = window.setInterval(spawn, SPAWN_EVERY_MS);
    return () => window.clearInterval(timer);
  }, []);

  const remove = useCallback((key: number) => setCards((current) => current.filter((card) => card.key !== key)), []);

  return (
    <div className="wait-cards" aria-hidden="true" data-testid="online-waiting-cards">
      {cards.map((card) => <WaitingCard key={card.key} cardId={card.cardId} slot={card.slot} tilt={((card.key * 7) % 25) - 12} onDone={() => remove(card.key)} />)}
    </div>
  );
}
