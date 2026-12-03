import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { SIMON_INTRO_DIALOGUES } from '../data/simonIntro';

const ENTRY_DURATION_MS = 1_450;
const EXIT_DURATION_MS = 950;
const TYPEWRITER_STEP_MS = 24;

export function SimonIntro({ onComplete }: { onComplete: () => void }) {
  const [sceneVisible, setSceneVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const [revealedCharacters, setRevealedCharacters] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const completionCallback = useRef(onComplete);
  const dialogue = SIMON_INTRO_DIALOGUES[lineIndex];
  const isLastLine = lineIndex === SIMON_INTRO_DIALOGUES.length - 1;
  const lineComplete = revealedCharacters >= dialogue.length;

  useEffect(() => {
    completionCallback.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSceneVisible(true), 40);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const delay = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ENTRY_DURATION_MS;
    const timer = window.setTimeout(() => setEntered(true), delay);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!entered || leaving || lineComplete) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRevealedCharacters(dialogue.length);
      return;
    }

    const timer = window.setTimeout(() => {
      setRevealedCharacters((visible) => Math.min(visible + 2, dialogue.length));
    }, TYPEWRITER_STEP_MS);
    return () => window.clearTimeout(timer);
  }, [dialogue.length, entered, leaving, lineComplete, revealedCharacters]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => completionCallback.current(), EXIT_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  function advance() {
    if (!entered || leaving) return;

    if (!lineComplete) {
      setRevealedCharacters(dialogue.length);
      return;
    }

    if (isLastLine) {
      setLeaving(true);
      return;
    }

    setLineIndex((current) => current + 1);
    setRevealedCharacters(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    advance();
  }

  return (
    <main
      className={`simon-intro${sceneVisible ? ' is-scene-visible' : ''}${entered ? ' is-entered' : ''}${leaving ? ' is-leaving' : ''}`}
      role="button"
      tabIndex={0}
      aria-label="Introdução de Simon Muran. Toque, clique ou pressione Enter para avançar."
      onClick={advance}
      onKeyDown={handleKeyDown}
      data-testid="simon-intro"
    >
      <img
        className="simon-intro__background"
        src="/assets/intro/temple-night-simon.webp"
        alt=""
        aria-hidden="true"
        draggable={false}
      />
      <div className="simon-intro__atmosphere" aria-hidden="true" />

      <div className="simon-intro__chapter" aria-hidden="true">
        <span className="simon-intro__chapter-mark" />
        <span>MEMÓRIAS DO REINO</span>
      </div>

      <img
        className={`simon-intro__character${entered ? ' is-visible' : ''}`}
        src="/assets/intro/simon-muran.webp"
        alt=""
        aria-hidden="true"
        draggable={false}
      />

      <section className="simon-intro__dialogue" aria-hidden="true">
        <div className="simon-intro__dialogue-heading">
          <div>
            <span className="simon-intro__eyebrow">O CONSELHEIRO DO REINO</span>
            <h1 className="simon-intro__speaker">SIMON MURAN</h1>
          </div>
          <span className="simon-intro__counter">
            {String(lineIndex + 1).padStart(2, '0')} <i /> {String(SIMON_INTRO_DIALOGUES.length).padStart(2, '0')}
          </span>
        </div>
        <p className="simon-intro__text">
          {entered ? dialogue.slice(0, revealedCharacters) : '\u00a0'}
          {entered && !lineComplete && <span className="simon-intro__caret" />}
        </p>
        <div className="simon-intro__footer">
          <span className="simon-intro__progress" aria-hidden="true">
            <span style={{ width: `${((lineIndex + (lineComplete ? 1 : revealedCharacters / dialogue.length)) / SIMON_INTRO_DIALOGUES.length) * 100}%` }} />
          </span>
          <span className="simon-intro__continue">
            {isLastLine && lineComplete ? 'TOQUE PARA CONTINUAR' : lineComplete ? 'TOQUE PARA AVANÇAR' : 'TOQUE PARA REVELAR'}
            <span aria-hidden="true"> ›</span>
          </span>
        </div>
      </section>

      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {entered ? `Simon Muran, fala ${lineIndex + 1} de ${SIMON_INTRO_DIALOGUES.length}: ${dialogue}` : 'Simon Muran está chegando.'}
      </span>

      <div className="simon-intro__fade" aria-hidden="true" />
    </main>
  );
}
