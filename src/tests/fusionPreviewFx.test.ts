import { beforeEach, describe, expect, it } from 'vitest';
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
});
