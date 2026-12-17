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

  it('permite selecionar cartas para fusão antes da prévia e bloqueia novas cartas enquanto ela está aberta', () => {
    const store = useUiStore.getState();
    store.toggleHand(2);
    store.toggleHand(4);
    expect(useUiStore.getState().selection).toEqual([2, 4]);
    expect(useUiStore.getState().fusionMode).toBe(false);

    useUiStore.getState().clearSelection();
    useUiStore.getState().toggleHand(2);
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

  it('mantém a prévia montada ao fechar os detalhes e só encerra após concluir o retorno', () => {
    useUiStore.getState().toggleHand(3);
    useUiStore.getState().setInvocationPreviewActive(true);
    useUiStore.getState().dismissPanel();

    expect(useUiStore.getState().panelOpen).toBe(false);
    expect(useUiStore.getState().invocationPreviewActive).toBe(true);
    expect(useUiStore.getState().invocationPreviewReturning).toBe(true);

    useUiStore.getState().finishInvocationPreviewReturn();
    expect(useUiStore.getState().invocationPreviewActive).toBe(false);
    expect(useUiStore.getState().invocationPreviewReturning).toBe(false);
  });

  it('retorna à prévia individual quando uma cadeia é reduzida a uma carta', () => {
    useUiStore.getState().toggleHand(1);
    useUiStore.getState().enableFusionMode();
    useUiStore.getState().toggleHand(3);
    useUiStore.getState().toggleHand(3);
    expect(useUiStore.getState().selection).toEqual([1]);
    expect(useUiStore.getState().fusionMode).toBe(false);
  });

  it('mantém os materiais bloqueados até a confirmação da prévia de fusão', () => {
    const store = useUiStore.getState();
    store.toggleHand(2);
    store.toggleHand(4);
    store.startFusionPreview(903, true);

    expect(useUiStore.getState().fusionPreviewPhase).toBe('combining');
    expect(useUiStore.getState().fusionPreviewCardId).toBe(903);
    expect(useUiStore.getState().fusionPreviewIsFusionResult).toBe(true);
    store.toggleHand(2);
    store.dismissPanel();
    expect(useUiStore.getState().selection).toEqual([2, 4]);
    expect(useUiStore.getState().panelOpen).toBe(true);

    useUiStore.getState().finishFusionPreviewAnimation();
    expect(useUiStore.getState().fusionPreviewPhase).toBe('result');
    expect(useUiStore.getState().fusionPreviewCardId).toBe(903);

    useUiStore.getState().setFusionPreviewCommitPending(true);
    expect(useUiStore.getState().consumeFusionPreviewCommitPending()).toBe(true);
    expect(useUiStore.getState().consumeFusionPreviewCommitPending()).toBe(false);

    useUiStore.getState().clearSelection();
    expect(useUiStore.getState().fusionPreviewPhase).toBe('idle');
    expect(useUiStore.getState().fusionPreviewCardId).toBeNull();
    expect(useUiStore.getState().fusionPreviewIsFusionResult).toBe(false);
  });

  it('mantém uma prévia de fallback sem sinalizar textura de fusão', () => {
    useUiStore.getState().startFusionPreview(905, false);
    useUiStore.getState().finishFusionPreviewAnimation();

    expect(useUiStore.getState().fusionPreviewPhase).toBe('result');
    expect(useUiStore.getState().fusionPreviewCardId).toBe(905);
    expect(useUiStore.getState().fusionPreviewIsFusionResult).toBe(false);
  });
});
