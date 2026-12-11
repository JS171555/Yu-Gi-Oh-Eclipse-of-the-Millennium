import { useRef, useState } from 'react';
import { ArrowLeft } from '../ui/icons';

interface Props {
  ionaUnlocked: boolean;
  ionaDefeatCount: number;
  onBack: () => void;
  onStartEvent: () => void;
}

const EVENT_DESCRIPTION = 'Nas misteriosas ruínas da antiga Atlântida, uma força sombria mantém uma alma aprisionada. Enfrente Iona em sua terrível forma demoníaca e descubra os segredos de sua transformação. Somente um verdadeiro duelista poderá vencer esse desafio e libertar sua alma da maldição!';

/** Catálogo de eventos especiais; a aventura de Iona reutiliza o fluxo narrativo já existente. */
export function SpecialEventsScreen({ ionaUnlocked, ionaDefeatCount, onBack, onStartEvent }: Props) {
  const [transitioning, setTransitioning] = useState(false);
  const transitionStarted = useRef(false);
  const eventCompleted = ionaUnlocked || ionaDefeatCount > 0;
  const progressLabel = eventCompleted
    ? ionaDefeatCount > 0
      ? `ALMA LIBERTA · ${ionaDefeatCount} ${ionaDefeatCount === 1 ? 'VITÓRIA' : 'VITÓRIAS'}`
      : 'ALMA LIBERTA · PROGRESSO MANTIDO'
    : 'DESAFIO DISPONÍVEL';
  const startLabel = eventCompleted ? 'JOGAR NOVAMENTE' : 'INICIAR EVENTO';
  const mapLabel = eventCompleted ? 'Jogar novamente A Maldição de Atlântida' : 'Iniciar A Maldição de Atlântida';
  const beginEventTransition = () => {
    if (transitionStarted.current) return;
    transitionStarted.current = true;
    setTransitioning(true);
  };

  return (
    <main className="special-events-screen" data-testid="special-events-screen" aria-label="Eventos especiais">
      <div className="special-events-screen__landscape" aria-hidden="true" />
      <div className="special-events-screen__veil" aria-hidden="true" />
      <button type="button" className="special-events-screen__back" onClick={onBack} data-testid="special-events-back">
        <ArrowLeft size={18} aria-hidden="true" />
        <span>MENU PRINCIPAL</span>
      </button>

      <div className="special-events-screen__content">
        <header className="special-events-screen__heading">
          <p className="special-events-screen__eyebrow">MEMÓRIAS OCULTAS · DESAFIOS LENDÁRIOS</p>
          <h1>EVENTOS ESPECIAIS</h1>
          <div className="special-events-screen__rule" aria-hidden="true"><span /></div>
          <p className="special-events-screen__subtitle">HISTÓRIAS QUE DESPERTAM ALÉM DO DUELO</p>
        </header>

        <article className="special-event-card" aria-labelledby="atlantis-event-title">
          <button
            type="button"
            className="special-event-card__map-launch"
            onClick={beginEventTransition}
            disabled={transitioning}
            aria-label={mapLabel}
            data-testid="special-event-map"
          >
            <span className="special-event-card__map-frame">
              <span className="special-event-card__map-orbit" aria-hidden="true" />
              <img
                className="special-event-card__map-image"
                src="/assets/events/atlantis-minimap.webp"
                alt="Mini mapa flutuante das ruínas antigas de Atlântida"
                draggable={false}
                decoding="async"
              />
            </span>
            <span className="special-event-card__map-status">
              {eventCompleted ? 'HISTÓRIA CONCLUÍDA' : 'EVENTO EM DESTAQUE'}
            </span>
            <span className="special-event-card__map-action">{startLabel}<span aria-hidden="true">›</span></span>
          </button>

          <div className="special-event-card__copy">
            <p className="special-event-card__eyebrow"><span>EVENTO 01</span><span>ATLÂNTIDA</span></p>
            <h2 id="atlantis-event-title">A Maldição <span>de Atlântida</span></h2>
            <div className="special-event-card__rule" aria-hidden="true"><span /></div>
            <p className="special-event-card__description">{EVENT_DESCRIPTION}</p>
            <div className={`special-event-card__progress${eventCompleted ? ' is-completed' : ''}`} role="status" data-testid="special-event-progress">
              <span className="special-event-card__progress-mark" aria-hidden="true">◇</span>
              <span>{progressLabel}</span>
            </div>
            <button type="button" className="special-event-card__start" onClick={beginEventTransition} disabled={transitioning} data-testid="special-event-start">
              <span>{startLabel}</span>
              <span className="special-event-card__start-arrow" aria-hidden="true">›</span>
            </button>
            <p className="special-event-card__note">Seu progresso e as recompensas já registradas permanecem preservados nas próximas tentativas.</p>
          </div>
        </article>

        <p className="special-events-screen__hint">TOQUE NO MAPA OU NO BOTÃO PARA INICIAR O DESAFIO</p>
      </div>
      {transitioning && (
        <div
          className="special-event-transition"
          data-testid="special-event-transition"
          aria-hidden="true"
          onAnimationEnd={onStartEvent}
        />
      )}
    </main>
  );
}
