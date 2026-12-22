import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { shouldReduceMotion } from '../store/settingsStore';

const EXIT_MS = 2300;
const EXIT_REDUCED_MS = 700;

/**
 * Tela de saída do menu radial: o Olho do Milênio desperta dentro de anéis dourados,
 * uma barra se enche e a cena escurece. Ao terminar, encerra a sessão (`onDone`, uma única vez).
 */
export function ExitLoading({ onDone }: { onDone: () => void }) {
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const timer = window.setTimeout(() => doneRef.current(), shouldReduceMotion() ? EXIT_REDUCED_MS : EXIT_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return createPortal(
    <div className="exit-loading" role="status" aria-live="polite" aria-label="Encerrando sessão" data-testid="exit-loading">
      <div className="exit-loading__glow" aria-hidden="true" />
      <div className="exit-loading__emblem" aria-hidden="true">
        <span className="exit-loading__ring exit-loading__ring--outer" />
        <span className="exit-loading__ring exit-loading__ring--inner" />
        <svg className="exit-loading__eye" viewBox="0 0 120 80" fill="none" stroke="#f5d98f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 40 C28 10 92 10 114 40 C92 70 28 70 6 40 Z" />
          <circle cx="60" cy="40" r="17" />
          <circle cx="60" cy="40" r="7" fill="#f5d98f" />
          <path d="M60 8 V0 M30 14 L25 7 M90 14 L95 7 M60 72 V80 M114 40 H120 M0 40 H6" strokeWidth="2" />
        </svg>
      </div>
      <p className="exit-loading__title">ENCERRANDO SESSÃO<span className="exit-loading__dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p>
      <p className="exit-loading__sub">OS SEGREDOS DO MILÊNIO AGUARDAM SEU RETORNO</p>
      <div className="exit-loading__bar" aria-hidden="true"><span /></div>
    </div>,
    document.body,
  );
}
