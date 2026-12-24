import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { DARTZ_EPILOGUE_DIALOGUES } from '../data/dartzIntro';
import { DARTZ_DUEL_SCENERY } from './ArenaScenery';
import { SimonIntro } from './SimonIntro';
import '../dartz-sky.css';

const SKY_AUTO_CONTINUE_MS = 12_000;
const SKY_EXIT_MS = 900;

/** Estrelas decorativas: posição e tempo fixos para não variar entre renders. */
const STARS = Array.from({ length: 46 }, (_, index) => ({
  left: `${(index * 53 + 7) % 100}%`,
  top: `${(index * 29 + 3) % 58}%`,
  '--star-size': `${1 + (index % 3)}px`,
  '--star-delay': `${-((index * 0.9) % 7)}s`,
  '--star-time': `${3 + (index % 5)}s`,
}) as CSSProperties);

/**
 * Epílogo do evento de Dartz: diálogos finais e, em seguida, uma cena contemplativa
 * com Dartz observando o céu estrelado de Atlântida (cenário e personagem fornecidos, animação em CSS).
 */
export function DartzStarrySky({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'dialogue' | 'sky'>('dialogue');
  const [leaving, setLeaving] = useState(false);
  const completed = useRef(false);
  const callback = useRef(onComplete);
  useEffect(() => { callback.current = onComplete; }, [onComplete]);

  const finish = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    setLeaving(true);
    window.setTimeout(() => callback.current(), window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : SKY_EXIT_MS);
  }, []);

  useEffect(() => {
    if (phase !== 'sky') return;
    const timer = window.setTimeout(finish, SKY_AUTO_CONTINUE_MS);
    return () => window.clearTimeout(timer);
  }, [finish, phase]);

  if (phase === 'dialogue') {
    return <SimonIntro
      key="dartz-epilogue"
      onComplete={() => setPhase('sky')}
      dialogues={DARTZ_EPILOGUE_DIALOGUES}
      sceneLabel="Epílogo de Dartz"
      dataTestId="dartz-epilogue-dialogue"
      finalPrompt="TOQUE PARA CONTINUAR"
      backgroundSrc="/assets/menu/menu-christmas-desktop.webp"
      mobileBackgroundSrc="/assets/menu/menu-christmas-mobile.webp"
      characterSrc="/assets/intro/dartz-winter.webp"
      chapterTitle="ATLÂNTIDA · A LUZ DESTA NOITE"
      variant="dartz"
    />;
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') {
      event.preventDefault();
      finish();
    }
  };

  return (
    <div
      className={`dartz-sky${leaving ? ' is-leaving' : ''}`}
      data-testid="dartz-starry-sky"
      role="button"
      tabIndex={0}
      aria-label="Dartz contempla o céu estrelado de Atlântida. Toque para voltar."
      onClick={finish}
      onKeyDown={onKeyDown}
    >
      <picture>
        <source media="(max-width: 760px) and (orientation: portrait)" srcSet={DARTZ_DUEL_SCENERY.mobileSrc} />
        <img className="dartz-sky__scene" src={DARTZ_DUEL_SCENERY.desktopSrc} alt="" draggable={false} />
      </picture>
      <div className="dartz-sky__night" aria-hidden="true" />
      <div className="dartz-sky__stars" aria-hidden="true">
        {STARS.map((style, index) => <i key={index} style={style} />)}
        <b className="dartz-sky__shooting" />
      </div>
      <img className="dartz-sky__dartz" src="/assets/intro/dartz-winter.webp" alt="" draggable={false} />
      <div className="dartz-sky__snow" aria-hidden="true" />
      <p className="dartz-sky__caption">ATLÂNTIDA · SOB AS ESTRELAS</p>
      <span className="dartz-sky__hint" aria-hidden="true">TOQUE PARA VOLTAR</span>
    </div>
  );
}
