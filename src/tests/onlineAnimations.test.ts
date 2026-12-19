import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { leaveSession } from '../online/onlineClient';
import { deferOnlineEffects, useGameStore } from '../store/gameStore';
import { db } from '../data';
import { asActive, baseGame, mon, setup } from './helpers';

const attackFx = vi.hoisted(() => ({
  captureAttackVisual: vi.fn(),
  playAttackVisual: vi.fn(),
}));

vi.mock('../ui/attackFx', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../ui/attackFx')>()),
  captureAttackVisual: attackFx.captureAttackVisual,
  playAttackVisual: attackFx.playAttackVisual,
}));

/** PvP online: as animações do modo offline precisam tocar também quando o servidor confirma a jogada. */
class MockWebSocket {
  static readonly CONNECTING = 0; static readonly OPEN = 1; static readonly CLOSING = 2; static readonly CLOSED = 3;
  static instances: MockWebSocket[] = [];
  readyState = MockWebSocket.CONNECTING;
  onopen: (() => unknown) | null = null;
  onmessage: ((e: { data: string }) => unknown) | null = null;
  onclose: (() => unknown) | null = null;
  onerror: (() => unknown) | null = null;
  constructor(readonly url: string) { MockWebSocket.instances.push(this); }
  send(): void { /* a jogada é só enviada; o servidor responde nos testes */ }
  close(): void { this.readyState = MockWebSocket.CLOSED; }
  open(): void { this.readyState = MockWebSocket.OPEN; this.onopen?.(); }
  receive(m: unknown): void { this.onmessage?.({ data: JSON.stringify(m) }); }
}

const store = new Map<string, string>();
const storageOf = () => ({ getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) });

function stubBrowser() {
  vi.stubGlobal('WebSocket', MockWebSocket);
  vi.stubGlobal('location', { protocol: 'https:' });
  vi.stubGlobal('window', { setTimeout, clearTimeout, addEventListener: () => undefined, matchMedia: () => ({ matches: false }) });
  vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: () => undefined });
  vi.stubGlobal('navigator', { userAgent: 'vitest', maxTouchPoints: 0 });
  vi.stubGlobal('sessionStorage', storageOf());
  vi.stubGlobal('localStorage', storageOf());
}

const MONSTER_ID = db.cards.find((card) => card.stars && card.stars.length > 0)!.id;

function duelStates() {
  const before = asActive(setup(baseGame(), 'opponent', { monsters: [mon(MONSTER_ID)] }), 'opponent');
  setup(before, 'player', { monsters: [null, mon(MONSTER_ID)] });
  const after = structuredClone(before);
  after.active = 'player';
  return { before, after };
}

function openDuel(state: unknown) {
  stubBrowser();
  useGameStore.getState().startOnline('Teste');
  const ws = MockWebSocket.instances.at(-1)!;
  ws.open();
  ws.receive({ type: 'duel.found', roomId: 'room-a', seat: 'player', opponentName: 'Oponente', resumeToken: 'tok', revision: 1, state });
  return ws;
}

beforeEach(() => {
  vi.useFakeTimers();
  MockWebSocket.instances = [];
  store.clear();
  attackFx.captureAttackVisual.mockReset();
  attackFx.playAttackVisual.mockReset();
});
afterEach(() => { useGameStore.getState().leaveGame(); leaveSession(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('PvP online: animações iguais às do offline', () => {
  it('anima o ataque do oponente capturando o campo ANTES de aplicar o snapshot', () => {
    const { before, after } = duelStates();
    const visual = { marker: 'ataque' };
    let gameWhenCaptured: unknown = null;
    attackFx.captureAttackVisual.mockImplementation(() => { gameWhenCaptured = useGameStore.getState().game; return visual; });

    const ws = openDuel(before);
    const gameBefore = useGameStore.getState().game;
    ws.receive({ type: 'duel.snapshot', roomId: 'room-a', revision: 2, state: after, events: [{ type: 'attack', attacker: 'opponent', attackerSlot: 0, target: 1 }] });

    expect(attackFx.captureAttackVisual).toHaveBeenCalledWith('opponent', 0, 1);
    expect(gameWhenCaptured).toBe(gameBefore);
    expect(useGameStore.getState().game).not.toBe(gameBefore);
    expect(attackFx.playAttackVisual).toHaveBeenCalledWith(visual);
  });

  it('não anima o ataque direto do oponente pelo store (o eventFx já cuida dele) nem o ataque do próprio jogador', () => {
    const { before, after } = duelStates();
    const ws = openDuel(before);
    ws.receive({ type: 'duel.snapshot', roomId: 'room-a', revision: 2, state: after, events: [{ type: 'attack', attacker: 'opponent', attackerSlot: 0, target: 'direct' }] });
    ws.receive({ type: 'duel.snapshot', roomId: 'room-a', revision: 3, state: after, events: [{ type: 'attack', attacker: 'player', attackerSlot: 1, target: 0 }] });
    expect(attackFx.captureAttackVisual).not.toHaveBeenCalled();
    expect(attackFx.playAttackVisual).not.toHaveBeenCalled();
  });

  it('os efeitos da jogada local só tocam quando o servidor confirma, e uma única vez', () => {
    const { before, after } = duelStates();
    const ws = openDuel(before);
    const run = vi.fn();
    const cancel = vi.fn();
    deferOnlineEffects(run, cancel);
    expect(run).not.toHaveBeenCalled();

    ws.receive({ type: 'duel.snapshot', roomId: 'room-a', revision: 2, state: after, events: [] });
    expect(run).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();

    ws.receive({ type: 'duel.snapshot', roomId: 'room-a', revision: 3, state: after, events: [] });
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('descarta os efeitos da jogada local quando o servidor rejeita a jogada', () => {
    const { before } = duelStates();
    const ws = openDuel(before);
    const run = vi.fn();
    const cancel = vi.fn();
    deferOnlineEffects(run, cancel);

    ws.receive({ type: 'duel.rejected', code: 'illegal', message: 'Jogada inválida', revision: 1 });
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(run).not.toHaveBeenCalled();
  });
});
