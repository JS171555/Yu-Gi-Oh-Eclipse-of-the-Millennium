import { applyAction } from '../engine/gameEngine';
import { RuleError, type GameAction, type GameEvent, type GameState } from '../types/game';
import type { PlayerId } from '../types/player';
import { decideNextAction } from './decisionEngine';
import { observe } from './observation';

/** Próxima ação do oponente controlado por IA: usa somente a observação filtrada. */
export function chooseAction(state: GameState, who: PlayerId = 'opponent'): GameAction {
  return decideNextAction(observe(state, who));
}

export interface AITurnResult {
  state: GameState;
  events: GameEvent[];
  actions: GameAction[];
}

const MAX_ACTIONS_PER_TURN = 40;

/** Passo único da IA (a interface usa este passo para animar ação por ação). */
export function stepAI(state: GameState, who: PlayerId = 'opponent'): { action: GameAction; state: GameState; events: GameEvent[] } {
  const action = chooseAction(state, who);
  try {
    const r = applyAction(state, action);
    return { action, ...r };
  } catch (e) {
    if (!(e instanceof RuleError)) throw e;
    // Rede de segurança: uma ação recusada pelo motor nunca trava a partida.
    const end: GameAction = { type: 'endTurn' };
    return { action: end, ...applyAction(state, end) };
  }
}

/** Joga o turno inteiro da IA até passar a vez (ou a partida terminar). */
export function playAITurn(state: GameState, who: PlayerId = 'opponent'): AITurnResult {
  let current = state;
  const events: GameEvent[] = [];
  const actions: GameAction[] = [];
  for (let i = 0; i < MAX_ACTIONS_PER_TURN && current.active === who && !current.winner; i++) {
    const step = stepAI(current, who);
    actions.push(step.action);
    events.push(...step.events);
    current = step.state;
  }
  if (current.active === who && !current.winner) {
    const r = applyAction(current, { type: 'endTurn' });
    actions.push({ type: 'endTurn' });
    events.push(...r.events);
    current = r.state;
  }
  return { state: current, events, actions };
}
