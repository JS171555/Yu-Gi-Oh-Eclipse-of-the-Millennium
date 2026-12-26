import { useEffect, useRef, useState, type KeyboardEvent, type TransitionEvent } from 'react';
import { somDialogo, somTransicao } from '../ui/duelSfx';
import { SIMON_INTRO_DIALOGUES, type DialogueLine } from '../data/simonIntro';
import { SIMON_DUEL_SCENERY } from './ArenaScenery';
import { SnowFall } from './SnowFall';
import { TalkingCanvas } from './TalkingCanvas';

const ENTRY_DURATION_MS = 1_450;
const CINEMATIC_ENTRY_DURATION_MS = 2_300;
const EXIT_DURATION_MS = 1_050;
const EXIT_SETTLE_MS = 140;
const TYPEWRITER_STEP_MS = 24;
const INTRO_DIALOGUE_LINES = SIMON_INTRO_DIALOGUES.map((text) => ({ speaker: 'SIMON MURAN' as const, text }));

export function SimonIntro({
  onComplete,
  dialogues = INTRO_DIALOGUE_LINES,
  sceneLabel = 'Introdução de Simon Muran',
  dataTestId = 'simon-intro',
  finalPrompt = 'TOQUE PARA CONTINUAR',
  backgroundSrc = SIMON_DUEL_SCENERY.desktopSrc,
  mobileBackgroundSrc,
  characterSrc = '/assets/intro/simon-muran.webp',
  characterTone,
  chapterTitle = 'MEMÓRIAS DO REINO',
  variant = 'simon',
  cinematicEntry = false,
}: {
  onComplete: () => void;
  dialogues?: readonly DialogueLine[];
  sceneLabel?: string;
  dataTestId?: string;
  finalPrompt?: string;
  backgroundSrc?: string | null;
  mobileBackgroundSrc?: string;
  characterSrc?: string;
  characterTone?: 'iona-human';
  chapterTitle?: string;
  variant?: 'simon' | 'iona' | 'royal-guard' | 'dartz';
  cinematicEntry?: boolean;
}) {
  const [sceneVisible, setSceneVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const [lineIndex, setLineIndex] = useState(0);
  const [revealedCharacters, setRevealedCharacters] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const completionCallback = useRef(onComplete);
  const completionCalled = useRef(false);
  const exitTimer = useRef<number | null>(null);
  const currentDialogue = dialogues[lineIndex];
  const dialogue = currentDialogue.text;
  const isLastLine = lineIndex === dialogues.length - 1;
  const lineComplete = revealedCharacters >= dialogue.length;

  useEffect(() => {
    completionCallback.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const timer = window.setTimeout(() => setSceneVisible(true), 40);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const delay = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
      ? 0
      : cinematicEntry ? CINEMATIC_ENTRY_DURATION_MS : ENTRY_DURATION_MS;
    const timer = window.setTimeout(() => setEntered(true), delay);
    return () => window.clearTimeout(timer);
  }, [cinematicEntry]);

  useEffect(() => {
    if (!entered || leaving || lineComplete) return;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false) {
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
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const exitDuration = cinematicEntry ? CINEMATIC_ENTRY_DURATION_MS : EXIT_DURATION_MS;
    exitTimer.current = window.setTimeout(finishLeaving, reducedMotion ? 0 : exitDuration);
    return () => {
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
    };
  }, [cinematicEntry, leaving]);

  function finishLeaving() {
    if (completionCalled.current) return;
    completionCalled.current = true;
    completionCallback.current();
  }

  function handleFadeTransitionEnd(event: TransitionEvent<HTMLDivElement>) {
    if (!leaving || event.target !== event.currentTarget || event.propertyName !== 'opacity') return;
    if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
    exitTimer.current = window.setTimeout(finishLeaving, EXIT_SETTLE_MS);
  }

  function advance() {
    if (!entered || leaving) return;

    if (!lineComplete) {
      setRevealedCharacters(dialogue.length);
      return;
    }

    if (isLastLine) {
      somTransicao.tocar();
      setLeaving(true);
      return;
    }

    somDialogo.tocar();
    setLineIndex((current) => current + 1);
    setRevealedCharacters(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    advance();
  }

  // Quem tem a boca animada: Dartz, Simon Muran (a arte padrão do Simon), o Guarda Real e a Iona (forma humana e demônio). A boca mexe enquanto a fala dele
  // está sendo digitada e para nas pausas de pontuação, nas falas do Atem e ao completar a linha.
  const talker = variant === 'dartz' ? 'dartz'
    : variant === 'simon' ? 'simon'
      : variant === 'royal-guard' ? 'guarda'
        : variant === 'iona' ? (characterTone === 'iona-human' ? 'iona-princesa' : 'iona-demonio')
          : null;
  const speaking = talker !== null && currentDialogue.speaker === (talker === 'dartz' ? 'DARTZ' : talker === 'guarda' ? 'GUARDA REAL' : talker.startsWith('iona') ? 'IONA' : 'SIMON MURAN')
    && entered && !leaving && !lineComplete && !/[.,!?…]/.test(dialogue[revealedCharacters - 1] ?? '');

  const speakerTitle = currentDialogue.speaker === 'ATEM'
    ? 'FALA DO JOGADOR'
    : currentDialogue.speaker === 'IONA'
      ? 'A RAINHA DE ATLÂNTIDA'
      : currentDialogue.speaker === 'GUARDA REAL'
        ? 'PROTETOR DO PALÁCIO'
        : currentDialogue.speaker === 'DARTZ'
          ? 'O REI DE ATLÂNTIDA'
          : 'O CONSELHEIRO DO REINO';

  return (
    <main
      className={`simon-intro simon-intro--${variant}${cinematicEntry ? ' is-cinematic-entry' : ''}${sceneVisible ? ' is-scene-visible' : ''}${entered ? ' is-entered' : ''}${leaving ? ' is-leaving' : ''}`}
      role="button"
      tabIndex={0}
      aria-label={`${sceneLabel}. Toque, clique ou pressione Enter para avançar.`}
      onClick={advance}
      onKeyDown={handleKeyDown}
      data-testid={dataTestId}
    >
      {backgroundSrc ? (
        <img
          className="simon-intro__background simon-intro__background--desktop"
          src={backgroundSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ) : null}
      {mobileBackgroundSrc ? (
        <img
          className="simon-intro__background simon-intro__background--mobile"
          src={mobileBackgroundSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ) : null}
      <div className="simon-intro__atmosphere" aria-hidden="true" />
      {/* Evento de Natal do Dartz: a neve do cenário também cai durante o diálogo. */}
      {variant === 'dartz' ? <SnowFall className="simon-intro__snow" /> : null}

      <div className="simon-intro__chapter" aria-hidden="true">
        <span className="simon-intro__chapter-mark" />
        <span>{chapterTitle}</span>
      </div>

      {talker ? (
        <TalkingCanvas
          falante={talker}
          className={`simon-intro__character${entered ? ' is-visible' : ''}${characterTone === 'iona-human' ? ' simon-intro__character--iona-human' : ''}`}
          src={characterSrc}
          speaking={speaking}
        />
      ) : (
        <img
          className={`simon-intro__character${entered ? ' is-visible' : ''}${characterTone === 'iona-human' ? ' simon-intro__character--iona-human' : ''}`}
          src={characterSrc}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      )}

      <section className="simon-intro__dialogue" aria-hidden="true">
        <div className="simon-intro__dialogue-heading">
          <div>
            <span className="simon-intro__eyebrow">{speakerTitle}</span>
            <h1 className="simon-intro__speaker">{currentDialogue.speaker}</h1>
          </div>
          <span className="simon-intro__counter">
            {String(lineIndex + 1).padStart(2, '0')} <i /> {String(dialogues.length).padStart(2, '0')}
          </span>
        </div>
        <p className="simon-intro__text">
          {entered ? dialogue.slice(0, revealedCharacters) : '\u00a0'}
          {entered && !lineComplete && <span className="simon-intro__caret" />}
        </p>
        <div className="simon-intro__footer">
          <span className="simon-intro__progress" aria-hidden="true">
            <span style={{ width: `${((lineIndex + (lineComplete ? 1 : revealedCharacters / dialogue.length)) / dialogues.length) * 100}%` }} />
          </span>
          <span className="simon-intro__continue">
            {isLastLine && lineComplete ? finalPrompt : lineComplete ? 'TOQUE PARA AVANÇAR' : 'TOQUE PARA REVELAR'}
            <span aria-hidden="true"> ›</span>
          </span>
        </div>
      </section>

      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {entered ? `${currentDialogue.speaker}, fala ${lineIndex + 1} de ${dialogues.length}: ${dialogue}` : `${sceneLabel} em andamento.`}
      </span>

      <div className="simon-intro__fade" aria-hidden="true" onTransitionEnd={handleFadeTransitionEnd} />
    </main>
  );
}
