import { useCallback, useEffect, useRef, useState, type AnimationEvent, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft } from '../ui/icons';
import { somSelecaoCarta, somTransicaoEvento } from '../ui/duelSfx';
import { SnowFall } from './SnowFall';

interface Props {
  ionaUnlocked: boolean;
  ionaDefeatCount: number;
  dartzUnlocked?: boolean;
  dartzDefeatCount?: number;
  onBack: () => void;
  onStartEvent: () => void;
  onStartDartzEvent?: () => void;
}

type EventId = 'iona' | 'dartz';
const EVENT_TITLES = ['O Natal Perdido de Atlântida', 'A Maldição de Atlântida'] as const;

const EVENT_SUMMARY = 'Nas ruínas submersas da antiga Atlântida, uma alma permanece aprisionada pela escuridão. Enfrente Iona em sua forma demoníaca e liberte-a da maldição.';
const DARTZ_EVENT_SUMMARY = 'Uma noite especial desperta antigas lembranças nas ruínas de Atlântida. Entre a neve e as luzes de um reino esquecido, Dartz relembra aquilo que o tempo jamais conseguiu apagar.';
/** Deve acompanhar a duração de `special-event-red-suspense` em index.css (a cor é configurável; o tempo é o mesmo). */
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

function progressText(completed: boolean, count: number, doneLabel: string, doneWithCount: string) {
  if (!completed) return 'DESAFIO DISPONÍVEL';
  return count > 0 ? `${doneWithCount} · ${count} ${count === 1 ? 'VITÓRIA' : 'VITÓRIAS'}` : doneLabel;
}

/** Catálogo de eventos especiais; cada evento reutiliza o fluxo narrativo e a transição de cortina já existentes. */
export function SpecialEventsScreen({ ionaUnlocked, ionaDefeatCount, dartzUnlocked = false, dartzDefeatCount = 0, onBack, onStartEvent, onStartDartzEvent }: Props) {
  const [transitioningEvent, setTransitioningEvent] = useState<EventId | null>(null);
  const transitionStarted = useRef(false);
  const eventStarted = useRef(false);
  const startEventCallbacks = useRef({ iona: onStartEvent, dartz: onStartDartzEvent });
  const transitioning = transitioningEvent !== null;
  const ionaCompleted = ionaUnlocked || ionaDefeatCount > 0;
  const dartzCompleted = dartzUnlocked || dartzDefeatCount > 0;
  const beginEventTransition = (event: EventId) => {
    if (transitionStarted.current) return;
    transitionStarted.current = true;
    somSelecaoCarta.tocar();
    somTransicaoEvento.tocar();
    setTransitioningEvent(event);
  };

  useEffect(() => {
    somTransicaoEvento.precarregar();
    somSelecaoCarta.precarregar();
  }, []);

  useEffect(() => {
    startEventCallbacks.current = { iona: onStartEvent, dartz: onStartDartzEvent };
  }, [onStartEvent, onStartDartzEvent]);

  const finishTransition = useCallback(() => {
    if (eventStarted.current || !transitioningEvent) return;
    eventStarted.current = true;
    startEventCallbacks.current[transitioningEvent]?.();
  }, [transitioningEvent]);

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

  const pagerRef = useRef<HTMLDivElement>(null);
  const [activePage, setActivePage] = useState(0);
  const handlePagerScroll = () => {
    const pager = pagerRef.current;
    if (!pager || pager.clientWidth === 0) return;
    setActivePage(Math.max(0, Math.min(EVENT_TITLES.length - 1, Math.round(pager.scrollLeft / pager.clientWidth))));
  };
  const goToPage = (index: number) => {
    const pager = pagerRef.current;
    if (!pager) return;
    setActivePage(index);
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    pager.scrollTo({ left: index * pager.clientWidth, behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const handleTransitionEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget && event.animationName === 'special-event-red-suspense') finishTransition();
  };

  return (
    <main className="special-events-screen" data-testid="special-events-screen" data-active-event={activePage} aria-label="EXTRA">
      <div className="special-events-screen__landscape" aria-hidden="true" />
      {/* Cada card de evento tem o seu fundo: ao trocar de card, o fundo do evento ativo aparece com um fade suave. */}
      <div className="special-events-screen__landscape special-events-screen__landscape--atlantis" data-testid="special-events-bg-atlantis" aria-hidden="true" />
      <div className="special-events-screen__veil" aria-hidden="true" />
      <div className="special-events-screen__rays" aria-hidden="true" />
      {/* Neve só no evento de Natal (card 0); desmonta ao trocar de card para não gastar animação à toa. */}
      {activePage === 0 && <SnowFall className="special-events-screen__snow" />}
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

        <div className="special-events-screen__pager" ref={pagerRef} onScroll={handlePagerScroll} data-testid="special-events-pager">
        <div className="special-events-screen__slide" data-testid="special-events-slide-0">
        <EventCard
          id="dartz-event-title"
          testPrefix="special-event-dartz"
          title={<>O Natal Perdido <span>de Atlântida</span></>}
          summary={DARTZ_EVENT_SUMMARY}
          mapSrc="/assets/events/dartz-winter-minimap.webp"
          mapAlt="Mini mapa flutuante de Atlântida coberta de neve e luzes de Natal"
          mapLabel={dartzCompleted ? 'Jogar novamente O Natal Perdido de Atlântida' : 'Iniciar O Natal Perdido de Atlântida'}
          completed={dartzCompleted}
          progressLabel={progressText(dartzCompleted, dartzDefeatCount, 'NATAL RECORDADO', 'NATAL RECORDADO')}
          startLabel={dartzCompleted ? 'JOGAR NOVAMENTE' : 'INICIAR EVENTO'}
          disabled={transitioning}
          onStart={() => beginEventTransition('dartz')}
        />
        </div>
        <div className="special-events-screen__slide" data-testid="special-events-slide-1">
        <EventCard
          id="atlantis-event-title"
          testPrefix="special-event"
          title={<>A Maldição <span>de Atlântida</span></>}
          summary={EVENT_SUMMARY}
          mapSrc="/assets/events/atlantis-minimap.webp"
          mapAlt="Mini mapa flutuante das ruínas antigas de Atlântida"
          mapImageClass="special-event-card__map-image--fit-art"
          mapLabel={ionaCompleted ? 'Jogar novamente A Maldição de Atlântida' : 'Iniciar A Maldição de Atlântida'}
          completed={ionaCompleted}
          progressLabel={progressText(ionaCompleted, ionaDefeatCount, 'ALMA LIBERTA', 'ALMA LIBERTA')}
          startLabel={ionaCompleted ? 'JOGAR NOVAMENTE' : 'INICIAR EVENTO'}
          disabled={transitioning}
          onStart={() => beginEventTransition('iona')}
        />
        </div>
        </div>
        <nav className="special-events-screen__dots" aria-label="Eventos">
          {EVENT_TITLES.map((title, index) => (
            <button
              key={title}
              type="button"
              className={`special-events-screen__dot${activePage === index ? ' is-active' : ''}`}
              aria-label={`Evento ${index + 1} de ${EVENT_TITLES.length}: ${title}`}
              aria-current={activePage === index ? 'true' : undefined}
              data-testid={`special-events-dot-${index}`}
              onClick={() => goToPage(index)}
            />
          ))}
        </nav>
      </div>
      {transitioning && (
        <div
          className={`special-event-transition${transitioningEvent === 'dartz' ? ' special-event-transition--white' : ''}`}
          data-variant={transitioningEvent === 'dartz' ? 'white' : 'red'}
          data-testid="special-event-transition"
          aria-hidden="true"
          onAnimationEnd={handleTransitionEnd}
        />
      )}
    </main>
  );
}

interface EventCardProps {
  id: string;
  testPrefix: string;
  title: ReactNode;
  summary: string;
  mapSrc: string;
  mapAlt: string;
  mapImageClass?: string;
  mapLabel: string;
  completed: boolean;
  progressLabel: string;
  startLabel: string;
  disabled: boolean;
  onStart: () => void;
}

function EventCard({ id, testPrefix, title, summary, mapSrc, mapAlt, mapImageClass, mapLabel, completed, progressLabel, startLabel, disabled, onStart }: EventCardProps) {
  return (
    <article className="special-event-card" aria-labelledby={id} data-testid={`${testPrefix}-card`}>
      <button type="button" className="special-event-card__map-launch" onClick={onStart} disabled={disabled} aria-label={mapLabel} data-testid={`${testPrefix}-map`}>
        <span className="special-event-card__map-frame">
          <span className="special-event-card__map-glow" aria-hidden="true" />
          <span className="special-event-card__map-orbit" aria-hidden="true" />
          <span className="special-event-card__map-orbit special-event-card__map-orbit--outer" aria-hidden="true" />
          <img className={`special-event-card__map-image${mapImageClass ? ` ${mapImageClass}` : ''}`} src={mapSrc} alt={mapAlt} draggable={false} decoding="async" />
        </span>
      </button>
      <div className="special-event-card__copy">
        <h2 id={id}>{title}</h2>
        <p className="special-event-card__description">{summary}</p>
        <div className={`special-event-card__progress${completed ? ' is-completed' : ''}`} role="status" data-testid={`${testPrefix}-progress`}>
          <span className="special-event-card__progress-mark" aria-hidden="true" />
          <span>{progressLabel}</span>
        </div>
        <button type="button" className="special-event-card__start" onClick={onStart} disabled={disabled} data-testid={`${testPrefix}-start`}>
          <span>{startLabel}</span>
          <span className="special-event-card__start-arrow" aria-hidden="true">›</span>
        </button>
      </div>
    </article>
  );
}
