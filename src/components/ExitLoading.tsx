import { useEffect, useRef } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';

const EXIT_MS = 1700;
const EXIT_REDUCED_MS = 600;

/**
 * Saída do menu radial, inteira dentro do círculo: o conteúdo da opção se recolhe,
 * um único filete dourado percorre o aro interno e um ponto de luz se acende e apaga.
 * Ao terminar, encerra a sessão (`onDone`, uma única vez).
 */
export function OrbExit({ onDone }: { onDone: () => void }) {
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    const timer = window.setTimeout(() => doneRef.current(), shouldReduceMotion() ? EXIT_REDUCED_MS : EXIT_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return (
    <span className="orb-exit" role="status" aria-live="polite" aria-label="Encerrando sessão" data-testid="exit-loading">
      <svg className="orb-exit__ring" viewBox="0 0 100 100" aria-hidden="true">
        <circle className="orb-exit__track" cx="50" cy="50" r="49" />
        <circle className="orb-exit__sweep" cx="50" cy="50" r="49" pathLength="100" />
      </svg>
      <i className="orb-exit__dot" aria-hidden="true" />
    </span>
  );
}
