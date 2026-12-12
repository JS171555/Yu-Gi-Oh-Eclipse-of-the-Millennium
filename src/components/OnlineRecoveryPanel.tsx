import { useEffect, useState } from 'react';

/**
 * Enquanto a reconexão automática ainda está tentando, a saída para o lobby fica escondida por este prazo:
 * no iPhone a volta do bloqueio de tela leva alguns segundos, e tocar em "Voltar ao lobby" encerrava a partida
 * dos dois jogadores mesmo quando ela ia se recuperar sozinha.
 */
export const RECOVERY_EXIT_DELAY_MS = 20_000;

interface OnlineRecoveryPanelProps {
  status: string;
  message: string | null;
  onReturn: () => void;
  /** Mostra a saída já de início (padrão: só em erro definitivo ou após RECOVERY_EXIT_DELAY_MS). */
  exitAvailable?: boolean;
}

export function OnlineRecoveryPanel({ status, message, onReturn, exitAvailable }: OnlineRecoveryPanelProps) {
  const definitive = status === 'error';
  const [waitedLongEnough, setWaitedLongEnough] = useState(false);
  useEffect(() => {
    if (definitive) return undefined;
    const timer = setTimeout(() => setWaitedLongEnough(true), RECOVERY_EXIT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [definitive]);
  const showExit = exitAvailable ?? (definitive || waitedLongEnough);
  return (
    <div className="fixed left-1/2 top-3 z-[100] w-[min(94vw,520px)] -translate-x-1/2" data-testid="online-recovery-panel">
      <section className="rounded-xl border border-gold/60 bg-night/95 p-4 text-center shadow-2xl" role="alert" aria-live="assertive">
        <h2 className="mb-2 font-display text-lg font-bold text-gold">
          {status === 'disconnected' ? 'Conexão interrompida' : status === 'error' ? 'Não foi possível manter o duelo' : 'Reconectando ao duelo…'}
        </h2>
        <p className="mb-3 text-sm leading-relaxed text-stone-200">
          {message ?? (status === 'disconnected' ? 'Tentando recuperar a partida automaticamente.' : 'Aguarde enquanto sincronizamos a partida.')}
        </p>
        {showExit ? (
          <button type="button" className="btn-gold px-5 py-2" onClick={onReturn}>
            Voltar ao lobby PvP
          </button>
        ) : (
          <p className="text-xs text-stone-400" data-testid="online-recovery-wait">A partida continua salva no servidor. Não feche o jogo.</p>
        )}
      </section>
    </div>
  );
}
