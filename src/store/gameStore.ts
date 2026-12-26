import { ATRASO_SOM_ATAQUE_S, somAtaque } from '../ui/duelSfx';
import { create } from 'zustand';
import { playAITurn, stepAI } from '../ai/opponentAI';
import { db } from '../data';
import { createGame, tryAction } from '../engine/gameEngine';
import { rollVictoryDrop, type DuelReward } from '../engine/drops';
import { useCollectionStore, validateCollectionDeck } from './collectionStore';
import type { GameAction, GameEvent, GameState } from '../types/game';
import { captureAttackVisual, playAttackVisual } from '../ui/attackFx';
import { prepareStarBoost } from '../ui/starBoostFx';
import { attackCanceledByTrap } from '../ui/trapFx';
import { getEquipRejectionAttempt, playEquipRejection } from '../ui/equipFx';
import { useUiStore } from '../ui/uiStore';
import { randomSeed } from '../utils/random';
import { connect, joinChallenge, joinQueue, leaveSession, requestRematch, resumeStoredSession, sendAction, wake, type OnlineClientHandlers } from '../online/onlineClient';

let pendingOnlineAction: GameAction | null = null;

/**
 * Efeitos visuais da jogada LOCAL no PvP online. Offline o motor responde na hora; online a jogada só vale
 * quando o servidor confirma (snapshot). Por isso esses efeitos esperam o snapshot e são descartados se a
 * jogada for rejeitada ou a partida terminar.
 */
let deferredOnlineEffects: { run: () => void; cancel: () => void } | null = null;

export function deferOnlineEffects(run: () => void, cancel: () => void): void {
  cancelDeferredOnlineEffects();
  deferredOnlineEffects = { run, cancel };
}

function runDeferredOnlineEffects(): void {
  const pending = deferredOnlineEffects;
  deferredOnlineEffects = null;
  if (!pending) return;
  try {
    pending.run();
  } catch {
    // Efeito é só apresentação: não pode interromper o duelo.
  }
}

function cancelDeferredOnlineEffects(): void {
  const pending = deferredOnlineEffects;
  deferredOnlineEffects = null;
  try {
    pending?.cancel();
  } catch {
    // Idem.
  }
}

/**
 * Mantém a metadata visual da fusão mesmo quando um servidor/reconexão antigo
 * entrega o snapshot sem isFusionResult, mas entrega os eventos da jogada.
 * Não altera regras nem cria fusões: apenas reconcilia a aparência confirmada.
 */
function restoreFusionResultFlags(state: GameState, events: GameEvent[], previous: GameState | null): GameState {
  const fusionEvents = events.filter((event): event is Extract<GameEvent, { type: 'fusion' }> => event.type === 'fusion');
  const hasPreviousFusion = previous?.players.player.monsters.some((monster, slot) => {
    const current = state.players.player.monsters[slot];
    return Boolean(monster?.isFusionResult && current && monster.uid === current.uid && monster.cardId === current.cardId);
  }) || previous?.players.opponent.monsters.some((monster, slot) => {
    const current = state.players.opponent.monsters[slot];
    return Boolean(monster?.isFusionResult && current && monster.uid === current.uid && monster.cardId === current.cardId);
  });
  if (fusionEvents.length === 0 && !hasPreviousFusion) return state;

  let players = state.players;
  let changed = false;
  for (const player of ['player', 'opponent'] as const) {
    for (let slot = 0; slot < state.players[player].monsters.length; slot += 1) {
      const monster = state.players[player].monsters[slot];
      const oldMonster = previous?.players[player].monsters[slot];
      if (!monster || monster.isFusionResult || !oldMonster?.isFusionResult) continue;
      if (monster.uid !== oldMonster.uid || monster.cardId !== oldMonster.cardId) continue;
      if (!changed) {
        players = { ...state.players };
        changed = true;
      }
      players[player] = { ...players[player], monsters: [...players[player].monsters] };
      players[player].monsters[slot] = { ...monster, isFusionResult: true };
    }
  }
  for (const fusion of fusionEvents) {
    const summon = events.find((event): event is Extract<GameEvent, { type: 'summon' }> =>
      event.type === 'summon'
      && event.player === fusion.player
      && event.cardId === fusion.resultId
      && !event.faceDown,
    );
    if (!summon) continue;
    const monster = state.players[fusion.player].monsters[summon.slot];
    if (!monster || monster.cardId !== fusion.resultId || monster.isFusionResult) continue;
    if (!changed) {
      players = { ...state.players };
      changed = true;
    }
    players[fusion.player] = {
      ...players[fusion.player],
      monsters: [...players[fusion.player].monsters],
    };
    players[fusion.player].monsters[summon.slot] = { ...monster, isFusionResult: true };
  }
  return changed ? { ...state, players } : state;
}

/** Primeiro duelista do jogo (Simon Muran, id 1 nos dados originais). */
export const FIRST_OPPONENT_ID = 1;

export interface GameStore {
  game: GameState | null;
  /** Estado imediatamente anterior à última ação (a interface usa para nomear cartas nos eventos). */
  prevGame: GameState | null;
  /** Eventos da última ação (para a camada de animação da Etapa 2). */
  lastEvents: GameEvent[];
  /** Mensagem de erro da última ação inválida (feedback visual). */
  error: string | null;
  /** Recompensa da vitória atual (rank + carta dropada), se houver. */
  lastReward: DuelReward | null;
  /** Garante que uma vitória conceda exatamente um drop. */
  rewardAwarded: boolean;
  online: boolean;
  onlineStatus: string;
  onlineRevision: number;
  onlineRoomId: string | null;
  /** Cresce a cada início de partida PvP (nova sala ou revanche); a apresentação dos duelistas toca uma vez por valor. */
  onlineMatchSeq: number;
  onlineSeat: 'player' | 'opponent' | null;
  onlineOpponentName: string | null;
  /** Partida ranqueada (sem revanche; resultado liquidado pelo servidor). */
  onlineRanked: boolean;
  /** Duelo direto contra um amigo (convite): muda os textos de espera e não usa a fila pública. */
  onlineChallenge: boolean;
  rankedResult: import('../online/protocol').RankedResultMessage | null;
  onlineRematchStatus: 'idle' | 'waiting' | 'starting';
  onlineRematchAccepted: boolean;
  onlineRematchAcceptedCount: number;
  /** Conexão do OPONENTE (a nossa fica em onlineStatus). Queda do oponente não bloqueia a nossa tela. */
  onlinePeerStatus: 'connected' | 'disconnected';
  /** Horário (ms) até quando o servidor segura a sala esperando o oponente voltar. */
  onlinePeerGraceUntil: number | null;

  startGame: (seed?: number, playerDeck?: readonly number[], duelistId?: number) => void;
  startOnline: (displayName?: string, ranked?: { accessToken: string }) => void;
  /** Duelo direto contra um amigo (convite aceito); não usa a fila pública nem o ranqueado. */
  startChallenge: (inviteId: string, accessToken: string) => void;
  /** Retoma a partida PvP desta aba após recarregar a página; false se não houver sessão salva. */
  resumeOnline: () => boolean;
  /** Ação do jogador humano. Devolve false (e preenche `error`) se for inválida. */
  dispatch: (action: GameAction) => boolean;
  /** Executa UMA ação da IA (para animar passo a passo). */
  stepOpponent: () => GameAction | null;
  /** Executa o turno inteiro da IA de uma vez. */
  runOpponentTurn: () => void;
  /** Encerra a partida atual e limpa o estado transitório da interface. */
  leaveGame: () => void;
  acceptRematch: () => void;
  clearError: () => void;
}

/** Handlers do cliente PvP, compartilhados entre entrar na fila e retomar após recarregar a página. */
function onlineHandlers(): OnlineClientHandlers {
  const get = useGameStore.getState;
  return {
      onStatus: (status, message) => useGameStore.setState({ onlineStatus: status, ...(message ? { error: message } : status === 'matched' ? { error: null } : {}) }),
      onMatched: (roomId, seat, _token, opponentName, revision, state) => {
        cancelDeferredOnlineEffects();
        pendingOnlineAction = null;
        // Reconexão na mesma sala não é início de partida: só uma sala nova (ou recarregar a página) reinicia a apresentação.
        const sameMatch = Boolean(get().game) && get().onlineRoomId === roomId;
        useGameStore.setState({ game: state, prevGame: null, lastEvents: [], online: true, onlineRoomId: roomId, onlineMatchSeq: sameMatch ? get().onlineMatchSeq : get().onlineMatchSeq + 1, onlineSeat: seat, onlineRevision: revision, onlineOpponentName: opponentName, onlineStatus: 'matched', error: null, onlineRematchStatus: 'idle', onlineRematchAccepted: false, onlineRematchAcceptedCount: 0, onlinePeerStatus: 'connected', onlinePeerGraceUntil: null });
      },
      onSnapshot: (snapshot) => {
        pendingOnlineAction = null;
        if (snapshot.revision < get().onlineRevision) return;
        const rematchStarting = get().onlineRematchStatus === 'starting';
        // Revanche: o estado anterior tinha vencedor e o novo não tem; é uma partida nova na mesma sala.
        const newMatchInRoom = Boolean(get().game?.winner) && !snapshot.state.winner;
        const events = snapshot.events as GameEvent[];
        const state = restoreFusionResultFlags(snapshot.state, events, get().game);
        // O DOM ainda mostra o estado anterior: é a hora de capturar o ataque do oponente, como a IA offline faz.
        const opponentAttack = attackCanceledByTrap(events) ? undefined : events.find(
          (event): event is Extract<GameEvent, { type: 'attack' }> => event.type === 'attack' && event.attacker === 'opponent' && event.target !== 'direct',
        );
        const opponentStarBoost = opponentAttack ? prepareStarBoost(get().game, 'opponent', opponentAttack.attackerSlot, opponentAttack.target) : null;
        const opponentAttackVisual = opponentAttack ? captureAttackVisual('opponent', opponentAttack.attackerSlot, opponentAttack.target) : null;
        useGameStore.setState({ game: state, prevGame: get().game, lastEvents: events, onlineRevision: snapshot.revision, ...(newMatchInRoom ? { onlineMatchSeq: get().onlineMatchSeq + 1 } : {}), online: true, error: null, onlineStatus: 'matched', ...(state.winner || rematchStarting ? {} : { onlineRematchStatus: 'idle', onlineRematchAccepted: false, onlineRematchAcceptedCount: 0 }) });
        if (opponentAttack) {
          try {
            opponentStarBoost?.play();
            const launch = () => {
              somAtaque.tocar(ATRASO_SOM_ATAQUE_S);
              if (opponentAttackVisual) playAttackVisual(opponentAttackVisual);
              else useUiStore.getState().addFx({ [`opponent:${opponentAttack.attackerSlot}`]: 'fx-lunge-down', [`player:${opponentAttack.target}`]: 'fx-hit' }, 900);
            };
            if (opponentStarBoost) setTimeout(launch, opponentStarBoost.lead); else launch();
          } catch {
            // O snapshot já foi aplicado; falha visual não pode interromper o duelo.
          }
        }
        runDeferredOnlineEffects();
      },
      onRejected: (message) => {
        const action = pendingOnlineAction;
        cancelDeferredOnlineEffects();
        pendingOnlineAction = null;
        if (action) {
          try {
            const game = get().game;
            const rejection = game ? getEquipRejectionAttempt(game, action) : null;
            if (rejection) playEquipRejection(rejection);
          } catch {
            // O efeito é cosmético e não pode interferir na mensagem de rejeição.
          }
        }
        useGameStore.setState({ error: message });
      },
      onPeer: (status, graceMs) => {
        if (status === 'left') {
          useGameStore.getState().leaveGame();
          return;
        }
        // A queda é do OPONENTE: a nossa conexão continua boa. Não mostramos o painel de "Conexão
        // interrompida" (com saída para o lobby), só um aviso discreto enquanto o servidor segura a sala.
        if (status === 'disconnected') useGameStore.setState({ onlinePeerStatus: 'disconnected', onlinePeerGraceUntil: Date.now() + (graceMs ?? 0) });
        else useGameStore.setState({ onlinePeerStatus: 'connected', onlinePeerGraceUntil: null });
      },
      onSessionLost: (message) => {
        useGameStore.getState().leaveGame();
        useGameStore.setState({ onlineStatus: 'error', error: message });
      },
      onRanked: (event) => useGameStore.setState(event.type === 'found' ? { onlineRanked: true, rankedResult: null } : { onlineRanked: true, rankedResult: event.result }),
      onRematch: (status, acceptedCount, acceptedByMe) => useGameStore.setState({ onlineRematchStatus: status, onlineRematchAccepted: acceptedByMe, onlineRematchAcceptedCount: acceptedCount }),
    };
}

export const useGameStore = create<GameStore>((set, get) => ({
  game: null,
  prevGame: null,
  lastEvents: [],
  error: null,
  lastReward: null,
  rewardAwarded: false,
  online: false,
  onlineStatus: 'idle',
  onlineRevision: 0,
  onlineRoomId: null,
  onlineMatchSeq: 0,
  onlineSeat: null,
  onlineOpponentName: null,
  onlineRanked: false,
  onlineChallenge: false,
  rankedResult: null,
  onlineRematchStatus: 'idle',
  onlineRematchAccepted: false,
  onlineRematchAcceptedCount: 0,
  onlinePeerStatus: 'connected',
  onlinePeerGraceUntil: null,

  startGame: (seed = randomSeed(), playerDeck, duelistId = FIRST_OPPONENT_ID) => {
    cancelDeferredOnlineEffects();
    pendingOnlineAction = null;
    const collection = useCollectionStore.getState();
    const requestedDeck = playerDeck ?? collection.deck;
    const deck = validateCollectionDeck(requestedDeck, collection.owned).length === 0
      ? requestedDeck
      : db.starterDeck.cards;
    const { state, events } = createGame({
      seed,
      playerDeck: deck,
      duelistId,
    });
    set({
      online: false,
      onlineRanked: false,
      onlineChallenge: false,
      rankedResult: null,
      onlineStatus: 'idle',
      onlineRevision: 0,
      onlineRoomId: null,
      onlineSeat: null,
      onlineOpponentName: null,
      onlineRematchStatus: 'idle',
      onlineRematchAccepted: false,
      onlineRematchAcceptedCount: 0,
      onlinePeerStatus: 'connected',
      onlinePeerGraceUntil: null,
      game: state,
      prevGame: null,
      lastEvents: events,
      error: null,
      lastReward: null,
      rewardAwarded: false,
    });
  },

  startOnline: (displayName = 'Duelista', ranked) => {
    cancelDeferredOnlineEffects();
    pendingOnlineAction = null;
    const collection = useCollectionStore.getState();
    const deck = validateCollectionDeck(collection.deck, collection.owned).length === 0 ? collection.deck : db.starterDeck.cards;
    const playerId = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
    connect(onlineHandlers());
    set({ online: true, onlineRanked: false, onlineChallenge: false, rankedResult: null, onlineStatus: 'connecting', error: null, lastReward: null, rewardAwarded: false, onlineRematchStatus: 'idle', onlineRematchAccepted: false, onlineRematchAcceptedCount: 0 });
    joinQueue(playerId, displayName, deck, ranked);
  },

  startChallenge: (inviteId, accessToken) => {
    cancelDeferredOnlineEffects();
    pendingOnlineAction = null;
    const collection = useCollectionStore.getState();
    const deck = validateCollectionDeck(collection.deck, collection.owned).length === 0 ? collection.deck : db.starterDeck.cards;
    connect(onlineHandlers());
    set({ online: true, onlineRanked: false, onlineChallenge: true, rankedResult: null, onlineStatus: 'connecting', error: null, lastReward: null, rewardAwarded: false, onlineRematchStatus: 'idle', onlineRematchAccepted: false, onlineRematchAcceptedCount: 0 });
    joinChallenge(inviteId, deck, accessToken);
  },

  resumeOnline: () => {
    if (get().online) return false;
    if (!resumeStoredSession(onlineHandlers())) return false;
    set({ online: true, onlineStatus: 'connecting', error: null, lastReward: null, rewardAwarded: false });
    return true;
  },

  dispatch: (action) => {
    const game = get().game;
    if (get().online) {
      if (!game || game.active !== 'player') {
        set({ error: 'Não é o seu turno' });
        return false;
      }
      const sent = sendAction(globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, get().onlineRevision, action);
      if (!sent) {
        set({ error: 'Conexão indisponível. A jogada não foi enviada; aguarde a reconexão.', onlineStatus: 'disconnected' });
        // No iPhone o socket costuma estar morto ao voltar do bloqueio: reconecta já, sem esperar o backoff.
        wake();
        return false;
      }
      pendingOnlineAction = action;
      return true;
    }
    if (!game || game.active !== 'player') {
      set({ error: 'Não é o seu turno' });
      return false;
    }
    const r = tryAction(game, action);
    if (!r.ok) {
      set({ error: r.error });
      return false;
    }
    commitResult(r.result.state, game, r.result.events);
    return true;
  },

  stepOpponent: () => {
    const game = get().game;
    if (!game || game.active !== 'opponent' || game.winner) return null;
    const step = stepAI(game, 'opponent');
    const attackVisual = step.action.type === 'attack' && step.action.target !== 'direct'
      ? captureAttackVisual('opponent', step.action.attackerSlot, step.action.target)
      : null;
    const aiStarBoost = step.action.type === 'attack' ? prepareStarBoost(game, 'opponent', step.action.attackerSlot, step.action.target) : null;
    commitResult(step.state, game, step.events);
    if (step.action.type === 'attack' && step.action.target !== 'direct' && !attackCanceledByTrap(step.events)) {
      try {
        aiStarBoost?.play();
        const aiAction = step.action;
        const launch = () => {
          somAtaque.tocar(ATRASO_SOM_ATAQUE_S);
          if (attackVisual) playAttackVisual(attackVisual);
          else useUiStore.getState().addFx({ [`opponent:${aiAction.attackerSlot}`]: 'fx-lunge-down', [`player:${aiAction.target}`]: 'fx-hit' }, 900);
        };
        if (aiStarBoost) setTimeout(launch, aiStarBoost.lead); else launch();
      } catch {
        // A ação da IA já foi aplicada; falha visual não pode interromper os próximos passos.
      }
    }
    return step.action;
  },

  runOpponentTurn: () => {
    const game = get().game;
    if (!game || game.active !== 'opponent' || game.winner) return;
    const r = playAITurn(game, 'opponent');
    commitResult(r.state, game, r.events);
  },

  leaveGame: () => {
    cancelDeferredOnlineEffects();
    pendingOnlineAction = null;
    if (get().online) leaveSession();
    set({
      game: null,
      prevGame: null,
      lastEvents: [],
      error: null,
      lastReward: null,
      rewardAwarded: false,
      online: false,
      onlineStatus: 'idle',
      onlineRevision: 0,
      onlineRoomId: null,
      onlineSeat: null,
      onlineOpponentName: null,
      onlineRematchStatus: 'idle',
      onlineRematchAccepted: false,
      onlineRematchAcceptedCount: 0,
      onlinePeerStatus: 'connected',
      onlinePeerGraceUntil: null,
    });
    useUiStore.getState().resetAll();
  },

  acceptRematch: () => {
    const state = get();
    if (!state.online || state.onlineRematchAccepted || !state.game?.winner) return;
    set({ onlineRematchStatus: 'waiting', onlineRematchAccepted: true, onlineRematchAcceptedCount: Math.max(1, state.onlineRematchAcceptedCount) });
    requestRematch();
  },

  clearError: () => set({ error: null }),
}));

/**
 * Aplica um resultado do motor e, na primeira vitória do jogador, concede o
 * drop oficial do oponente de acordo com o rank POW/TEC calculado.
 */
function commitResult(state: GameState, prev: GameState, events: GameEvent[]): void {
  const store = useGameStore.getState();
  const shouldAwardReward = state.winner === 'player' && !store.rewardAwarded;

  // A vitória é o resultado autoritativo do duelo e deve ser aplicada antes da
  // recompensa. Assim, nenhuma falha ao sortear/registrar um drop pode impedir
  // que LP zerado, deck esgotado ou Exodia encerrem a partida corretamente.
  useGameStore.setState({
    game: state,
    prevGame: prev,
    lastEvents: events,
    error: null,
    ...(shouldAwardReward ? { lastReward: null, rewardAwarded: true } : {}),
  });

  if (!shouldAwardReward) return;

  try {
    const drop = rollVictoryDrop(state);
    // A tabela de drops pertence ao oponente da partida, não ao duelista da demo.
    const { copies, isNew } = useCollectionStore.getState().addDrop(drop.cardId, state.opponentId);
    const reward: DuelReward = { ...drop, copies, isNew };
    useGameStore.setState({ lastReward: reward });
  } catch (error) {
    // Dados de drop inválidos não podem transformar uma vitória em erro. O
    // registro fica disponível para diagnóstico, mas o duelo permanece ganho.
    console.error('Falha ao conceder a recompensa da vitória; resultado preservado.', error);
  }
}
