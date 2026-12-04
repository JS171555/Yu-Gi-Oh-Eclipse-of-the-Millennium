import { beforeEach, describe, expect, it } from 'vitest';
import { nextPreviewPosition } from '../components/PlacementPicker';
import { useUiStore } from '../ui/uiStore';

describe('prévia e posição da carta', () => {
  beforeEach(() => useUiStore.getState().resetAll());

  it('alterna entre invocação normal e ataque oculto em cada rotação', () => {
    expect(nextPreviewPosition('attack')).toBe('attack-facedown');
    expect(nextPreviewPosition('attack-facedown')).toBe('attack');
  });

  it('mantém a carta na mão após selecioná-la e abre a prévia somente quando solicitado', () => {
    useUiStore.getState().toggleHand(2);
    expect(useUiStore.getState().invocationPreviewActive).toBe(false);

    useUiStore.getState().setInvocationPreviewActive(true);
    expect(useUiStore.getState().invocationPreviewActive).toBe(true);
    useUiStore.getState().toggleHand(2);
    expect(useUiStore.getState().invocationPreviewActive).toBe(false);
  });

  it('bloqueia outra carta durante a prévia e permite seleção múltipla no modo de fusão', () => {
    const store = useUiStore.getState();
    store.toggleHand(2);
    store.setInvocationPreviewActive(true);
    store.toggleHand(4);
    expect(useUiStore.getState().selection).toEqual([2]);
    expect(useUiStore.getState().fusionMode).toBe(false);
    expect(useUiStore.getState().invocationPreviewActive).toBe(true);

    useUiStore.getState().enableFusionMode();
    useUiStore.getState().toggleHand(4);
    expect(useUiStore.getState().selection).toEqual([2, 4]);
    expect(useUiStore.getState().fusionMode).toBe(true);
  });

  it('retorna à prévia individual quando uma cadeia é reduzida a uma carta', () => {
    useUiStore.getState().toggleHand(1);
    useUiStore.getState().enableFusionMode();
    useUiStore.getState().toggleHand(3);
    useUiStore.getState().toggleHand(3);
    expect(useUiStore.getState().selection).toEqual([1]);
    expect(useUiStore.getState().fusionMode).toBe(false);
  });
});
