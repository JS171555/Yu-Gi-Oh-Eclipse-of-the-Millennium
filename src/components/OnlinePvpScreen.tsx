import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';

export function OnlinePvpScreen({ onBack }: { onBack: () => void }) {
  const status = useGameStore((s) => s.onlineStatus);
  const [name, setName] = useState(() => localStorage.getItem('eclipse:pvp-name') ?? 'Duelista');
  const startOnline = useGameStore((s) => s.startOnline);
  const leaveGame = useGameStore((s) => s.leaveGame);
  useEffect(() => {
    localStorage.setItem('eclipse:pvp-name', name.trim() || 'Duelista');
    startOnline(name.trim() || 'Duelista');
    return () => { if (!useGameStore.getState().game) leaveGame(); };
  }, []);
  return (
    <main className="online-screen" data-testid="online-pvp-screen">
      <div className="online-screen__orb" aria-hidden="true" />
      <section className="online-panel">
        <p className="online-panel__eyebrow">NETWORK DUEL · MATCHMAKING</p>
        <h1>ONLINE PvP</h1>
        <p className="online-panel__lead">Encontre outro duelista e dispute com o deck salvo no seu laboratório.</p>
        <label className="online-panel__label" htmlFor="online-name">Seu nome de duelista</label>
        <input id="online-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} />
        <div className="online-status" role="status" aria-live="polite">
          <span className={`online-status__dot ${status.includes('disconnected') ? 'is-warning' : ''}`} />
          <strong>{status === 'waiting' ? 'Aguardando oponente…' : status === 'matched' ? 'Oponente encontrado' : status === 'connecting' ? 'Conectando ao servidor…' : status}</strong>
          <small>Partidas são validadas no servidor para manter os dois campos sincronizados.</small>
        </div>
        <button type="button" className="online-panel__back" onClick={() => { leaveGame(); onBack(); }}>Voltar ao menu</button>
      </section>
    </main>
  );
}
