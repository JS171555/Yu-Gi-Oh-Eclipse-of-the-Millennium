import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';
import { runEventFx } from './eventFx';
import { useUiStore } from './uiStore';
import { fakeTrapActivation } from './trapFx';
import type { GameEvent } from '../types/game';

type MagicEvent = Extract<GameEvent, { type: 'magic' }>;

export function subscribeToMediaQuery(query: string, onChange: (matches: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};

  const mediaQuery = window.matchMedia(query);
  const notify = () => onChange(mediaQuery.matches);
  notify();

  if (typeof mediaQuery.addEventListener === 'function') {
    mediaQuery.addEventListener('change', notify);
    return () => mediaQuery.removeEventListener('change', notify);
  }
  if (typeof mediaQuery.addListener === 'function') {
    mediaQuery.addListener(notify);
    return () => mediaQuery.removeListener(notify);
  }
  return () => {};
}

export function useMediaQuery(query: string): boolean {
  const get = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => subscribeToMediaQuery(query, setMatches), [query]);
  return matches;
}

/** Converte cada lote de eventos do motor em mensagens e animações. */
export function useEventFx(releasedMagicEvent: MagicEvent | null = null, releasedTrapEvent: unknown = null): void {
  const lastEvents = useGameStore((s) => s.lastEvents);
  useEffect(() => {
    const magicEvent = lastEvents.find((event): event is MagicEvent => event.type === 'magic');
    if (magicEvent && magicEvent !== releasedMagicEvent) return;
    // Fake Trap: log e aviso só depois da animação completa.
    const trapEvent = fakeTrapActivation(lastEvents);
    if (trapEvent && trapEvent !== releasedTrapEvent) return;
    const { game, prevGame } = useGameStore.getState();
    if (!game) return;
    try {
      runEventFx(lastEvents, game, prevGame);
    } catch (error) {
      // Efeitos e mensagens são só apresentação: uma falha aqui não pode desmontar o duelo.
      console.error('[eventFx]', error);
    }
  }, [lastEvents, releasedMagicEvent, releasedTrapEvent]);
}

const FIRST_STEP_DELAY = 1100;
const STEP_DELAY = 1150;

/**
 * Faz a IA jogar o turno do oponente ação por ação, com pausas para as animações.
 * A decisão e as regras vêm do motor/IA; aqui só há o ritmo.
 */
export function useOpponentTurn(paused = false): void {
  const game = useGameStore((s) => s.game);
  const online = useGameStore((s) => s.online);
  const lastActor = useGameStore((s) => s.lastEvents);
  useEffect(() => {
    if (online || paused || !game || game.winner || game.active !== 'opponent') return;
    // Primeira ação do turno espera o banner; as seguintes, a animação anterior.
    const justStarted = lastActor.some((e) => e.type === 'turn-start');
    const timer = setTimeout(() => useGameStore.getState().stepOpponent(), justStarted ? FIRST_STEP_DELAY : STEP_DELAY);
    return () => clearTimeout(timer);
  }, [game, lastActor, online, paused]);

  // Ao iniciar o turno do jogador, limpa qualquer seleção residual.
  const active = game?.active;
  useEffect(() => {
    if (active === 'player') useUiStore.getState().clearSelection();
  }, [active]);
}

/** Mostra o resultado só depois de a última animação terminar. */
export function useDelayedResult(delayMs = 1500): boolean {
  const winner = useGameStore((s) => s.game?.winner ?? null);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!winner) {
      setShow(false);
      return;
    }
    const t = setTimeout(() => setShow(true), delayMs);
    return () => clearTimeout(t);
  }, [winner, delayMs]);
  return show;
}
