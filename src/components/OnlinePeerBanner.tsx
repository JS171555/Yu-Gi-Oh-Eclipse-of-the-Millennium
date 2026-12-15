import { useEffect, useState } from 'react';

interface OnlinePeerBannerProps {
  /** Horário (ms) até quando o servidor segura a sala esperando o oponente. */
  graceUntil: number | null;
  /** Encerra a sessão atual e retorna ao lobby Online PvP. */
  onLeave: () => void;
}

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** Aviso discreto de que o OPONENTE caiu (ex.: bloqueou o iPhone), com saída voluntária. */
export function OnlinePeerBanner({ graceUntil, onLeave }: OnlinePeerBannerProps) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="pointer-events-none fixed left-1/2 top-1/2 z-[90] flex w-[min(94vw,460px)] -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 rounded-lg border border-gold/50 bg-night/90 px-3 py-2 text-center text-sm text-stone-200 shadow-xl" role="status" aria-live="polite" data-testid="online-peer-banner">
      <span className="min-w-0">O oponente perdeu a conexão e está voltando…</span>
      {graceUntil ? <span className="shrink-0 text-gold">({formatRemaining(graceUntil - now)})</span> : null}
      <button type="button" className="pointer-events-auto shrink-0 rounded border border-gold/60 px-2.5 py-1 text-xs font-semibold text-gold transition hover:bg-gold/10" onClick={onLeave} aria-label="Sair da partida online">
        Sair
      </button>
    </div>
  );
}
