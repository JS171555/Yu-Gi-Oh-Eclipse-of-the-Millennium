import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { SnowFall } from './SnowFall';
import { useChristmasGiftStore } from '../gift/christmasGiftStore';
import { shouldReduceMotion } from '../store/settingsStore';
import { MillenniumChestAnimation, type ChestAnimationState } from '../ui/millennium-chest-animation.js';

const CHEST_ASSETS = '/assets/intro/millennium-chest';
const GIFT_ASSETS = '/assets/intro/christmas-gift';
const CLAIM_ERROR = 'Não foi possível resgatar o presente agora. Verifique a conexão e toque na caixa para tentar de novo.';

/**
 * Presente de Natal: reaproveita a MESMA animação da Caixa do Milênio (MillenniumChestAnimation) e as mesmas
 * classes visuais da tela de boas-vindas, mas é independente dela: outra tela, outro estado, outra recompensa.
 * A carta só aparece depois que o servidor confirma o resgate (`beforeBurst`); se falhar, a caixa volta ao início.
 */
export function ChristmasGiftScreen({ onViewDeck, onBack }: { onViewDeck: () => void; onBack: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLElement>(null);
  const actionsRef = useRef<HTMLElement>(null);
  const animationRef = useRef<MillenniumChestAnimation | null>(null);
  const [animationState, setAnimationState] = useState<ChestAnimationState>('loading');
  const [completed, setCompleted] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [claimError, setClaimError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion = shouldReduceMotion();
    const animation = new MillenniumChestAnimation(canvas, {
      closedSrc: `${CHEST_ASSETS}/caixa_fechada.webp`,
      openSrc: `${CHEST_ASSETS}/caixa_aberta.webp`,
      deckSrc: `${GIFT_ASSETS}/santa-claws-card.webp`,
      deckWidth: 0.4, // a carta aparece maior que o deck original: é a estrela do presente
      shakeDuration: reducedMotion ? 0.45 : 2,
      riseDuration: reducedMotion ? 0.55 : 1.5,
      screenFlash: reducedMotion ? 0.12 : 0.35,
      onStateChange: setAnimationState,
      beforeBurst: async () => {
        setClaimError(false);
        const ok = await useChristmasGiftStore.getState().claim();
        if (!ok) setClaimError(true);
        return ok;
      },
      onAbort: () => setClaimError(true),
      onComplete: () => setCompleted(true),
    });
    animationRef.current = animation;
    void animation.ready.catch(() => { setLoadError(true); setAnimationState('loading'); });
    return () => {
      animation.destroy();
      if (animationRef.current === animation) animationRef.current = null;
    };
  }, []);

  // Mesma reserva de área segura da tela original: a caixa cabe entre o título e o card de ações.
  useEffect(() => {
    const overlay = overlayRef.current;
    const heading = headingRef.current;
    const actions = actionsRef.current;
    if (!overlay || !heading || !actions) return undefined;
    const applySafeArea = () => {
      animationRef.current?.setSafeArea({
        top: heading.offsetTop + heading.offsetHeight,
        bottom: Math.max(0, overlay.clientHeight - actions.offsetTop),
      });
    };
    applySafeArea();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(applySafeArea);
    observer?.observe(overlay); observer?.observe(heading); observer?.observe(actions);
    window.addEventListener('resize', applySafeArea);
    return () => { observer?.disconnect(); window.removeEventListener('resize', applySafeArea); };
  }, []);

  function handleCanvasKeyDown(event: KeyboardEvent<HTMLCanvasElement>) {
    if ((event.key === 'Enter' || event.key === ' ') && animationRef.current?.state === 'idle') {
      event.preventDefault();
      void animationRef.current.play();
    }
  }

  const showTapHint = animationState === 'idle' && !completed && !claimError;
  const claiming = animationState === 'shaking';

  return (
    <main className="main-menu-screen millennium-welcome christmas-gift" data-testid="christmas-gift" aria-label="PRESENTE DE NATAL">
      <div className="main-menu__landscape main-menu__landscape--hub" aria-hidden="true" />
      <div className="main-menu__vignette main-menu__vignette--hub" aria-hidden="true" />
      <SnowFall />
      <canvas
        ref={canvasRef}
        className="millennium-welcome__canvas"
        data-testid="christmas-gift-canvas"
        role="button"
        tabIndex={loadError ? -1 : 0}
        aria-label="PRESENTE DE NATAL"
        aria-disabled={animationState !== 'idle'}
        onKeyDown={handleCanvasKeyDown}
      />
      <div ref={overlayRef} className="millennium-welcome__overlay">
        <header ref={headingRef} className="millennium-welcome__heading">
          <h1>PRESENTE DE NATAL</h1>
          <p className="millennium-welcome__subheading">UM PRESENTE EXCLUSIVO PARA VOCÊ</p>
        </header>

        {claimError ? (
          <p className="millennium-welcome__hint christmas-gift__error" role="alert" data-testid="christmas-gift-error">{CLAIM_ERROR}</p>
        ) : showTapHint ? (
          <p className="millennium-welcome__hint" role="status" aria-live="polite">TOQUE NA CAIXA</p>
        ) : claiming ? (
          <p className="millennium-welcome__hint" role="status" aria-live="polite">ABRINDO O PRESENTE…</p>
        ) : null}

        <footer
          ref={actionsRef}
          className={`millennium-welcome__actions${completed ? '' : ' is-pending'}`}
          data-testid={completed ? 'christmas-gift-actions' : undefined}
          aria-hidden={completed ? undefined : true}
        >
          <p>SANTA CLAWS FOI ADICIONADA À SUA COLEÇÃO.</p>
          <div className="millennium-welcome__buttons">
            <button type="button" tabIndex={completed ? undefined : -1} className="millennium-plate millennium-plate--deck" data-testid={completed ? 'christmas-gift-view-deck' : undefined} onClick={onViewDeck}>
              <span className="millennium-plate__icon" aria-hidden="true" />
              <span className="millennium-plate__label">VER DECK</span>
            </button>
            <button type="button" tabIndex={completed ? undefined : -1} className="millennium-plate millennium-plate--back" data-testid={completed ? 'christmas-gift-back' : undefined} onClick={onBack}>
              <span className="millennium-plate__icon" aria-hidden="true" />
              <span className="millennium-plate__label">VOLTAR</span>
            </button>
          </div>
        </footer>
      </div>
    </main>
  );
}
