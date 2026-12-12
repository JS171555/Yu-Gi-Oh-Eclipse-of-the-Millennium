interface OnlineRecoveryPanelProps {
  status: string;
  message: string | null;
  onReturn: () => void;
}

export function OnlineRecoveryPanel({ status, message, onReturn }: OnlineRecoveryPanelProps) {
  return (
    <div className="fixed left-1/2 top-3 z-[100] w-[min(94vw,520px)] -translate-x-1/2" data-testid="online-recovery-panel">
      <section className="rounded-xl border border-gold/60 bg-night/95 p-4 text-center shadow-2xl" role="alert" aria-live="assertive">
        <h2 className="mb-2 font-display text-lg font-bold text-gold">
          {status === 'disconnected' ? 'Conexão interrompida' : status === 'error' ? 'Não foi possível manter o duelo' : 'Reconectando ao duelo…'}
        </h2>
        <p className="mb-3 text-sm leading-relaxed text-stone-200">
          {message ?? (status === 'disconnected' ? 'Tentando recuperar a partida automaticamente.' : 'Aguarde enquanto sincronizamos a partida.')}
        </p>
        <button type="button" className="btn-gold px-5 py-2" onClick={onReturn}>
          Voltar ao lobby PvP
        </button>
      </section>
    </div>
  );
}
