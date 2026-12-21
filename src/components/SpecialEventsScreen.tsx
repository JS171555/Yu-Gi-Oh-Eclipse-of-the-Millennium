import { useCallback, useEffect, useRef, useState, type AnimationEvent, type CSSProperties } from 'react';
import { ArrowLeft } from '../ui/icons';

interface Props {
  ionaUnlocked: boolean;
  ionaDefeatCount: number;
  onBack: () => void;
  onStartEvent: () => void;
}

const EVENT_SUMMARY = 'Nas ruínas submersas da antiga Atlântida, uma alma permanece aprisionada pela escuridão. Enfrente Iona em sua forma demoníaca e liberte-a da maldição.';
/** Deve acompanhar a duração de `special-event-red-suspense` em index.css. */
const EVENT_TRANSITION_MS = 2_800;
const REDUCED_TRANSITION_MS = 500;
const TRANSITION_FALLBACK_MS = 150;

/** Partículas de luz que sobem do fundo do mar (apenas decorativas; posição/tempo fixos para não variar entre renders). */
const MOTES = Array.from({ length: 14 }, (_, index) => ({
  left: `${(index * 37 + 8) % 96}%`,
  '--mote-size': `${3 + (index % 4)}px`,
  '--mote-delay': `${-((index * 1.7) % 12)}s`,
  '--mote-time': `${11 + (index % 5) * 2.2}s`,
}) as CSSProperties);

/** Catálogo de eventos especiais; a aventura de Iona reutiliza o fluxo narrativo já existente. */
export function SpecialEventsScreen({ ionaUnlocked, ionaDefeatCount, onBack, onStartEvent }: Props) {
  const [transitioning, setTransitioning] = useState(false);
  const transitionStarted = useRef(false);
  const eventStarted = useRef(false);
  const startEventCallback = useRef(onStartEvent);
  const eventCompleted = ionaUnlocked || ionaDefeatCount > 0;
  const progressLabel = eventCompleted
    ? ionaDefeatCount > 0
      ? `ALMA LIBERTA · ${ionaDefeatCount} ${ionaDefeatCount === 1 ? 'VITÓRIA' : 'VITÓRIAS'}`
      : 'ALMA LIBERTA'
    : 'DESAFIO DISPONÍVEL';
  const startLabel = eventCompleted ? 'JOGAR NOVAMENTE' : 'INICIAR EVENTO';
  const mapLabel = eventCompleted ? 'Jogar novamente A Maldição de Atlântida' : 'Iniciar A Maldição de Atlântida';
  const beginEventTransition = () => {
    if (transitionStarted.current) return;
    transitionStarted.current = true;
    setTransitioning(true);
  };

  useEffect(() => {
    startEventCallback.current = onStartEvent;
  }, [onStartEvent]);

  const finishTransition = useCallback(() => {
    if (eventStarted.current) return;
    eventStarted.current = true;
    startEventCallback.current();
  }, []);

  // Garante a troca de tela mesmo se o evento de animação for interrompido.
  useEffect(() => {
    if (!transitioning) return;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const timer = window.setTimeout(
      finishTransition,
      (reducedMotion ? REDUCED_TRANSITION_MS : EVENT_TRANSITION_MS) + TRANSITION_FALLBACK_MS,
    );
    return () => window.clearTimeout(timer);
  }, [finishTransition, transitioning]);

  const handleTransitionEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.animationName === 'special-event-red-suspense') finishTransition();
  };

  return (
    <main className="special-events-screen" data-testid="special-events-screen" aria-label="EXTRA">
      <div className="special-events-screen__landscape" aria-hidden="true" />
      <div className="special-events-screen__veil" aria-hidden="true" />
      <div className="special-events-screen__rays" aria-hidden="true" />
      <div className="special-events-screen__motes" aria-hidden="true">
        {MOTES.map((mote, index) => <i key={index} style={mote} />)}
      </div>
      <header className="screen-header special-events-screen__header">
        <button type="button" className="special-events-screen__back btn-menu-return screen-return" onClick={onBack} aria-label="Voltar ao menu" data-testid="special-events-back">
          <ArrowLeft size={18} aria-hidden="true" />
          <span>Voltar ao menu</span>
        </button>
        <h1 id="special-events-title" className="screen-title">EXTRA</h1>
      </header>

      <div className="special-events-screen__content" aria-labelledby="special-events-title">
        <header className="special-events-screen__heading">
          <div className="special-events-screen__rule" aria-hidden="true"><span /></div>
        </header>

        <article className="special-event-card" aria-labelledby="atlantis-event-title">
          <span className="special-event-card__corner special-event-card__corner--tl" aria-hidden="true" />
          <span className="special-event-card__corner special-event-card__corner--br" aria-hidden="true" />
          <button
            type="button"
            className="special-event-card__map-launch"
            onClick={beginEventTransition}
            disabled={transitioning}
            aria-label={mapLabel}
            data-testid="special-event-map"
          >
            <span className="special-event-card__map-frame">
              <span className="special-event-card__map-glow" aria-hidden="true" />
              <span className="special-event-card__map-orbit" aria-hidden="true" />
              <span className="special-event-card__map-orbit special-event-card__map-orbit--outer" aria-hidden="true" />
              <img
                className="special-event-card__map-image"
                src="/assets/events/atlantis-minimap.webp"
                alt="Mini mapa flutuante das ruínas antigas de Atlântida"
                draggable={false}
                decoding="async"
              />
            </span>
          </button>

          <div className="special-event-card__copy">
            <h2 id="atlantis-event-title">A Maldição <span>de Atlântida</span></h2>
            <p className="special-event-card__description">{EVENT_SUMMARY}</p>
            <div className={`special-event-card__progress${eventCompleted ? ' is-completed' : ''}`} role="status" data-testid="special-event-progress">
              <span className="special-event-card__progress-mark" aria-hidden="true" />
              <span>{progressLabel}</span>
            </div>
            <button type="button" className="special-event-card__start" onClick={beginEventTransition} disabled={transitioning} data-testid="special-event-start">
              <span>{startLabel}</span>
              <span className="special-event-card__start-arrow" aria-hidden="true">›</span>
            </button>
          </div>
        </article>
      </div>
      {transitioning && (
        <div
          className="special-event-transition"
          data-testid="special-event-transition"
          aria-hidden="true"
          onAnimationEnd={handleTransitionEnd}
        />
      )}
    </main>
  );
}
