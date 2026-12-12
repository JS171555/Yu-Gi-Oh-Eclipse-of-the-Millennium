interface OnlineRecoveryPanelProps {
  status: string;
  message: string | null;
  onReturn: () => void;
}

export function OnlineRecoveryPanel({ status, message, onReturn }: OnlineRecoveryPanelProps) {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-night/80 p-4" data-testid="online-recovery-panel">
      <section className="w-full max-w-md rounded-xl border border-gold/60 bg-night p-6 text-center shadow-2xl" role="alert" aria-live="assertive">
        <h2 className="mb-3 font-display text-xl font-bold text-gold">
          {status === 'disconnected' ? 'Conexão interrompida' : status === 'error' ? 'Não foi possível manter o duelo' : 'Reconectando ao duelo…'}
        </h2>
        <p className="mb-5 text-sm leading-relaxed text-stone-200">
          {message ?? (status === 'disconnected' ? 'Tentando recuperar a partida automaticamente.' : 'Aguarde enquanto sincronizamos a partida.')}
        </p>
        <button type="button" className="btn-gold px-5 py-2" onClick={onReturn}>
          Voltar ao lobby PvP
        </button>
      </section>
    </div>
  );
}
