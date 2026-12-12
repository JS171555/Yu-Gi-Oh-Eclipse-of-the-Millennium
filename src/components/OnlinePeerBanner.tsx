import { useEffect, useState } from 'react';

interface OnlinePeerBannerProps {
  /** Horário (ms) até quando o servidor segura a sala esperando o oponente. */
  graceUntil: number | null;
}

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Aviso discreto de que o OPONENTE caiu (ex.: bloqueou o iPhone). Não bloqueia a tela nem oferece saída. */
export function OnlinePeerBanner({ graceUntil }: OnlinePeerBannerProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="pointer-events-none fixed left-1/2 top-3 z-[90] w-[min(92vw,420px)] -translate-x-1/2 rounded-lg border border-gold/50 bg-night/90 px-4 py-2 text-center text-sm text-stone-200 shadow-xl" role="status" aria-live="polite" data-testid="online-peer-banner">
      O oponente perdeu a conexão e está voltando…
      {graceUntil ? <span className="ml-1 text-gold">({formatRemaining(graceUntil - now)})</span> : null}
    </div>
  );
}
