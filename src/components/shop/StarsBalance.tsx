import { useEffect, useRef, useState } from 'react';
import { shouldReduceMotion } from '../../store/settingsStore';

/** Saldo de Stars (usa o mesmo WebP otimizado da estrela do PvP Ranqueado). */
export function StarsIcon({ size = 18 }: { size?: number }) {
  return <img className="shop-stars__icon" src="/assets/ranked/star.webp" alt="" width={size} height={size} decoding="async" draggable={false} />;
}

/** Contagem suave até o novo valor; `hold` congela o número (ex.: enquanto as estrelas ainda voam). */
function useCountUp(target: number, hold: boolean): number {
  const [shown, setShown] = useState(target);
  const shownRef = useRef(target);
  useEffect(() => {
    if (hold) return undefined;
    const start = shownRef.current;
    if (start === target) return undefined;
    if (shouldReduceMotion()) { shownRef.current = target; setShown(target); return undefined; }
    const begin = performance.now();
    const duration = Math.min(900, 350 + Math.abs(target - start) * 40);
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - begin) / duration);
      const value = Math.round(start + (target - start) * (1 - Math.pow(1 - t, 3)));
      shownRef.current = value; setShown(value);
      if (t < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [target, hold]);
  return shown;
}

export function StarsBalance({ stars, label = 'Seu saldo', hold = false, pulse = 0 }: { stars: number; label?: string; hold?: boolean; pulse?: number }) {
  const shown = useCountUp(stars, hold);
  return (
    <div className="shop-balance" role="status" aria-label={`${label}: ${stars} Stars`} data-testid="shop-balance" data-shop-balance>
      <span key={pulse} className={pulse ? 'shop-balance__icon is-pulse' : 'shop-balance__icon'} data-shop-balance-icon><StarsIcon size={26} /></span>
      <span className="shop-balance__text">
        <small className="shop-balance__label" aria-hidden="true">Saldo</small>
        <strong>{shown.toLocaleString('pt-BR')}<em>Stars</em></strong>
      </span>
    </div>
  );
}

export function StarsAmount({ value, className = '' }: { value: number; className?: string }) {
  return <span className={`shop-stars ${className}`}><StarsIcon size={15} /><b>{value.toLocaleString('pt-BR')}</b></span>;
}
