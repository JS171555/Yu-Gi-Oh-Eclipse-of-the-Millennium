import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runEventFx } from '../ui/eventFx';
import { useUiStore } from '../ui/uiStore';
import type { GameEvent } from '../types/game';
import { baseGame, idOf } from './helpers';

const resultId = idOf('Mystical Elf');
const events: GameEvent[] = [
  {
    type: 'fusion',
    player: 'player',
    steps: [{ kind: 'fusion', inputs: [idOf('Petit Dragon'), idOf('Mystical Elf')], output: resultId }],
    resultId,
  },
  { type: 'summon', player: 'player', cardId: resultId, slot: 0, faceDown: false, position: 'attack' },
];

describe('FX da fusão pré-visualizada', () => {
  beforeEach(() => useUiStore.getState().resetAll());
  afterEach(() => vi.useRealTimers());

  it('usa a animação normal de invocação depois do commit pré-visualizado', () => {
    useUiStore.getState().setFusionPreviewCommitPending(true);
    runEventFx(events, baseGame(), null);

    expect(useUiStore.getState().fx['player:0']).toBe('fx-summon-player');
    expect(useUiStore.getState().fusionPreviewCommitPending).toBe(false);
  });

  it('mantém a animação de fusão nos commits sem prévia', () => {
    runEventFx(events, baseGame(), null);
    expect(useUiStore.getState().fx['player:0']).toBe('fx-fusion-player');
  });

  it('exibe o aviso curto quando a fusão falha', () => {
    vi.useFakeTimers();
    runEventFx([{ type: 'fusion-failed', player: 'player', inputs: [idOf('Petit Dragon')] }], baseGame(), null);

    expect(useUiStore.getState().banner?.text).toBe('Fusão falhou');
  });

  it('mantém o aviso de falha e a animação normal de invocação após a prévia confirmada', () => {
    useUiStore.getState().setFusionPreviewCommitPending(true);
    runEventFx([
      { type: 'fusion-failed', player: 'player', inputs: [idOf('Petit Dragon')] },
      { type: 'summon', player: 'player', cardId: resultId, slot: 0, faceDown: false, position: 'attack' },
    ], baseGame(), null);

    expect(useUiStore.getState().banner?.text).toBe('Fusão falhou');
    expect(useUiStore.getState().fx['player:0']).toBe('fx-summon-player');
    expect(useUiStore.getState().fusionPreviewCommitPending).toBe(false);
  });
});
