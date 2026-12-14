import { useEffect, useMemo, useState } from 'react';
import { useCollectionStore } from '../store/collectionStore';
import { useGameStore } from '../store/gameStore';
import { ArrowLeft } from '../ui/icons';
import { readPvpPlayerName, savePvpPlayerName } from '../ui/pvpStorage';

function statusCopy(status: string): { title: string; detail: string; tone: 'idle' | 'active' | 'warning' } {
  if (status === 'waiting') return { title: 'Procurando duelista', detail: 'Você será conectado automaticamente quando outro jogador entrar na fila.', tone: 'active' };
  if (status === 'matched') return { title: 'Oponente encontrado', detail: 'Preparando a arena e sincronizando os dois decks.', tone: 'active' };
  if (status === 'connecting') return { title: 'Conectando ao servidor', detail: 'Aguarde enquanto o canal seguro de duelo é estabelecido.', tone: 'active' };
  if (status.includes('disconnected')) return { title: 'Reconectando', detail: 'A partida permanece protegida durante a janela de reconexão.', tone: 'warning' };
  if (status === 'idle') return { title: 'Pronto para duelar', detail: 'Entre na fila quando estiver preparado.', tone: 'idle' };
  return { title: status, detail: 'Confira sua conexão e tente novamente.', tone: 'warning' };
}

export function OnlinePvpScreen({ onBack, onOpenDeck }: { onBack: () => void; onOpenDeck: () => void }) {
  const status = useGameStore((s) => s.onlineStatus);
  const startOnline = useGameStore((s) => s.startOnline);
  const leaveGame = useGameStore((s) => s.leaveGame);
  const deck = useCollectionStore((s) => s.deck);
  const [name, setName] = useState(readPvpPlayerName);
  const statusInfo = statusCopy(status);
  const deckLabel = useMemo(() => `${deck.length} / 40 cartas`, [deck.length]);
  const isBusy = status === 'waiting' || status === 'connecting' || status === 'matched' || status.includes('disconnected');

  useEffect(() => () => {
    if (!useGameStore.getState().game) leaveGame();
  }, [leaveGame]);

  function joinMatchmaking() {
    const safeName = name.trim() || 'Duelista';
    savePvpPlayerName(safeName);
    startOnline(safeName);
  }

  function cancelMatchmaking() {
    leaveGame();
  }

  function returnToMenu() {
    leaveGame();
    onBack();
  }

  return (
    <main className="online-screen" data-testid="online-pvp-screen">
      <div className="online-screen__backdrop" aria-hidden="true" />
      <div className="online-screen__grid" aria-hidden="true" />
      <div className="online-shell">
        <header className="screen-header online-header">
          <button type="button" className="online-back btn-menu-return screen-return" onClick={returnToMenu} aria-label="Voltar ao menu">
            <ArrowLeft size={18} aria-hidden="true" /> <span>Voltar ao menu</span>
          </button>
          <h1 id="online-title" className="screen-title online-title">PvP ONLINE</h1>
        </header>

        <section className="online-hero" aria-labelledby="online-title">
          <div className="online-beta-notice" role="note">
            <span className="online-beta-notice__dot" aria-hidden="true" />
            <span>PvP Online em fase de testes</span>
          </div>
        </section>

        <section className="online-content" aria-label="Acesso ao duelo online">
          <article className="online-card online-card--identity">
            <div className="online-card__heading">
              <h2>Seu duelista</h2>
            </div>
            <label className="online-field" htmlFor="online-name">
              <span>Nome exibido na arena</span>
              <input id="online-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} placeholder="Duelista" />
            </label>
          </article>

          <article className="online-card online-card--deck">
            <div className="online-card__heading">
              <h2>Deck ativo</h2>
            </div>
            <div className="online-deck-status">
              <span className="online-deck-status__seal" aria-hidden="true">✦</span>
              <div><strong>Deck do laboratório</strong><small>{deckLabel} · usado exatamente como salvo</small></div>
              <span className="online-deck-status__ok">OK</span>
            </div>
            <button type="button" className="online-secondary" onClick={onOpenDeck}>Editar deck antes de duelar <span aria-hidden="true">↗</span></button>
          </article>
        </section>

        <section className={`online-queue online-queue--${statusInfo.tone}`} role="status" aria-live="polite">
          <span className="online-queue__signal" aria-hidden="true" />
          <div className="online-queue__copy"><strong>{statusInfo.title}</strong><small>{statusInfo.detail}</small></div>
        </section>

        <div className="online-actions">
          <button type="button" className={`online-primary${isBusy ? ' online-primary--cancel' : ''}`} onClick={isBusy ? cancelMatchmaking : joinMatchmaking}>
            <span>{isBusy ? 'Cancelar' : 'Entrar na fila PvP'}</span><b aria-hidden="true">{isBusy ? '×' : '↗'}</b>
          </button>
        </div>

      </div>
    </main>
  );
}
