import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '../data';
import { applyAction } from '../engine/gameEngine';
import { attackCanceledByTrap, playFakeTrapCancel } from '../ui/trapFx';
import { asActive, baseGame, mon, setup } from './helpers';

const MONSTER_ID = db.cards.find((card) => card.stars && card.stars.length > 0)!.id;
const FAKE_TRAP_ID = 690;
const DESTROY_TRAP_ID = 682;

function directAttackInto(trapId: number) {
  const state = asActive(setup(baseGame(), 'opponent', { monsters: [mon(MONSTER_ID)] }), 'opponent');
  state.players.player.spells[0] = { uid: 9100, cardId: trapId, faceDown: true, turnsLeft: null };
  return applyAction(state, { type: 'attack', attackerSlot: 0, target: 'direct' });
}

describe('Fake Trap: evento do motor', () => {
  it('publica o evento da armadilha com dono, espaço e carta quando cancela o ataque', () => {
    const { events } = directAttackInto(FAKE_TRAP_ID);
    expect(events.find((event) => event.type === 'trap')).toEqual({ type: 'trap', player: 'player', slot: 0, cardId: FAKE_TRAP_ID, effect: 'cancel-attack' });
    expect(events.findIndex((event) => event.type === 'attack')).toBeLessThan(events.findIndex((event) => event.type === 'trap'));
    expect(attackCanceledByTrap(events)).toBe(true);
  });

  it('não publica o evento para as demais armadilhas de ataque', () => {
    const { events } = directAttackInto(DESTROY_TRAP_ID);
    expect(events.some((event) => event.type === 'trap')).toBe(false);
    expect(attackCanceledByTrap(events)).toBe(false);
  });
});

/** DOM mínimo: o ambiente de testes é node, então só o necessário para a animação é simulado. */
interface Fake {
  className: string;
  style: Record<string, string>;
  children: Fake[];
  textContent: string;
  attributes: Record<string, string>;
  setAttribute(key: string, value: string): void;
  appendChild(child: Fake): Fake;
  remove: ReturnType<typeof vi.fn>;
  animate: ReturnType<typeof vi.fn>;
  getBoundingClientRect(): { left: number; top: number; width: number; height: number };
}

function fakeElement(rect = { left: 0, top: 0, width: 0, height: 0 }): Fake {
  const element: Fake = {
    className: '',
    style: {},
    children: [],
    textContent: '',
    attributes: {},
    setAttribute(key: string, value: string) { this.attributes[key] = value; },
    appendChild(child: Fake) { this.children.push(child); return child; },
    remove: vi.fn(),
    animate: vi.fn(() => ({ finished: Promise.resolve() })),
    getBoundingClientRect: () => ({ ...rect }),
  };
  return element;
}

function stubDom(options: { dataset?: Record<string, string>; withTarget?: boolean } = {}) {
  const trapSlot = fakeElement({ left: 20, top: 400, width: 60, height: 80 });
  const attacker = fakeElement({ left: 40, top: 100, width: 60, height: 80 });
  const target = fakeElement({ left: 40, top: 300, width: 60, height: 80 });
  const body = fakeElement();
  const byTestId: Record<string, Fake> = {
    'player-spell-0': trapSlot,
    'opponent-monster-0 .card-wrap': attacker,
    'player-bar': target,
  };
  vi.stubGlobal('document', {
    body,
    documentElement: { dataset: options.dataset ?? {} },
    createElement: () => fakeElement(),
    querySelector: (selector: string) => {
      if (options.withTarget === false && selector.includes('-bar')) return null;
      const match = /data-testid="([^"]+)"\](.*)$/.exec(selector);
      if (!match) return null;
      return byTestId[`${match[1]}${match[2]}`] ?? null;
    },
  });
  vi.stubGlobal('window', { setTimeout, clearTimeout, matchMedia: () => ({ matches: false }) });
  return { body, attacker, trapSlot };
}

const CANCEL = { owner: 'player', slot: 0, cardId: FAKE_TRAP_ID, attacker: 'opponent', attackerSlot: 0, target: 'direct' } as const;

afterEach(() => vi.unstubAllGlobals());

describe('Fake Trap: animação', () => {
  it('monta uma única camada leve, repele o atacante e se remove ao terminar', async () => {
    const { body, attacker } = stubDom();
    expect(playFakeTrapCancel(CANCEL)).toBe('full');

    expect(body.children).toHaveLength(1);
    const layer = body.children[0];
    expect(layer.className).toBe('trap-fx-layer');
    const classes = layer.children.map((child) => child.className);
    expect(classes).toContain('trap-fx-card');
    expect(classes).toContain('trap-fx-barrier');
    expect(classes.filter((name) => name === 'trap-fx-shard')).toHaveLength(10);
    expect(layer.children.length).toBeLessThanOrEqual(16);
    layer.children.forEach((child) => expect(child.animate).toHaveBeenCalledTimes(1));

    expect(attacker.animate).toHaveBeenCalledTimes(1);
    expect(attacker.animate.mock.calls[0][1]).toMatchObject({ composite: 'add' });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(layer.remove).toHaveBeenCalled();
  });

  it('com movimento reduzido mostra só a carta e a barreira, sem mexer no atacante', () => {
    const { body, attacker } = stubDom({ dataset: { motion: 'reduced' } });
    expect(playFakeTrapCancel(CANCEL)).toBe('reduced');
    expect(body.children[0].children.map((child) => child.className)).toEqual(['trap-fx-card', 'trap-fx-barrier']);
    expect(attacker.animate).not.toHaveBeenCalled();
  });

  it('não toca com os efeitos desligados nem quando o alvo não está na tela', () => {
    const off = stubDom({ dataset: { effects: 'off' } });
    expect(playFakeTrapCancel(CANCEL)).toBe('unavailable');
    expect(off.body.children).toHaveLength(0);

    vi.unstubAllGlobals();
    const missing = stubDom({ withTarget: false });
    expect(playFakeTrapCancel(CANCEL)).toBe('unavailable');
    expect(missing.body.children).toHaveLength(0);
  });
});
