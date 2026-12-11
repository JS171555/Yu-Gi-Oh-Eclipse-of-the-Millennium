import { useEffect, useMemo, useState } from 'react';
import { useCollectionStore } from '../store/collectionStore';
import { useGameStore } from '../store/gameStore';

function statusCopy(status: string): { title: string; detail: string; tone: 'idle' | 'active' | 'warning' } {
  if (status === 'waiting') return { title: 'Procurando duelista', detail: 'Você será conectado automaticamente quando outro jogador entrar na fila.', tone: 'active' };
  if (status === 'matched') return { title: 'Oponente encontrado', detail: 'Preparando a arena e sincronizando os dois decks.', tone: 'active' };
  if (status === 'connecting') return { title: 'Conectando ao servidor', detail: 'Aguarde enquanto o canal seguro de duelo é estabelecido.', tone: 'active' };
  if (status.includes('disconnected')) return { title: 'Reconectando', detail: 'A partida permanece protegida durante a janela de reconexão.', tone: 'warning' };
  if (status === 'idle') return { title: 'Pronto para duelar', detail: 'Entre na fila quando estiver preparado.', tone: 'idle' };
  return { title: status, detail: 'Confira sua conexão e tente novamente.', tone: 'warning' };
}

export function OnlinePvpScreen({ onBack }: { onBack: () => void }) {
  const status = useGameStore((s) => s.onlineStatus);
  const startOnline = useGameStore((s) => s.startOnline);
  const leaveGame = useGameStore((s) => s.leaveGame);
  const deck = useCollectionStore((s) => s.deck);
  const [name, setName] = useState(() => localStorage.getItem('eclipse:pvp-name') ?? 'Duelista');
  const statusInfo = statusCopy(status);
  const deckLabel = useMemo(() => `${deck.length} / 40 cartas`, [deck.length]);
  const isBusy = status === 'waiting' || status === 'connecting' || status === 'matched' || status.includes('disconnected');

  useEffect(() => () => {
    if (!useGameStore.getState().game) leaveGame();
  }, [leaveGame]);

  function joinMatchmaking() {
    const safeName = name.trim() || 'Duelista';
    localStorage.setItem('eclipse:pvp-name', safeName);
    startOnline(safeName);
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
        <header className="online-header">
          <button type="button" className="online-back" onClick={returnToMenu} aria-label="Voltar ao menu principal">
            <span aria-hidden="true">←</span> Menu principal
          </button>
          <div className="online-header__mark" aria-label="Eclipse of the Millennium">
            <span className="online-header__mark-line" />
            <span>ECLIPSE <b>·</b> ONLINE</span>
            <span className="online-header__mark-line" />
          </div>
          <span className="online-beta">TEST BUILD</span>
        </header>

        <section className="online-hero" aria-labelledby="online-title">
          <p className="online-kicker">NETWORK DUEL · MATCHMAKING</p>
          <h1 id="online-title">Modo Online</h1>
          <p className="online-hero__lead">Encontre um duelista real e escreva o próximo capítulo da sua lenda.</p>
          <div className="online-beta-notice" role="note">
            <span className="online-beta-notice__dot" aria-hidden="true" />
            <span>Modo Online em fase de testes</span>
          </div>
        </section>

        <section className="online-content" aria-label="Acesso ao duelo online">
          <article className="online-card online-card--identity">
            <div className="online-card__heading">
              <span className="online-card__index">01</span>
              <div><p>IDENTIDADE</p><h2>Seu duelista</h2></div>
            </div>
            <label className="online-field" htmlFor="online-name">
              <span>Nome exibido na arena</span>
              <input id="online-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} placeholder="Duelista" />
            </label>
            <p className="online-field__hint">Use até 24 caracteres. O nome fica salvo apenas neste dispositivo.</p>
          </article>

          <article className="online-card online-card--deck">
            <div className="online-card__heading">
              <span className="online-card__index">02</span>
              <div><p>LOADOUT</p><h2>Deck ativo</h2></div>
            </div>
            <div className="online-deck-status">
              <span className="online-deck-status__seal" aria-hidden="true">✦</span>
              <div><strong>Deck do laboratório</strong><small>{deckLabel} · usado exatamente como salvo</small></div>
              <span className="online-deck-status__ok">OK</span>
            </div>
            <button type="button" className="online-secondary" onClick={onBack}>Editar deck antes de duelar <span aria-hidden="true">↗</span></button>
          </article>
        </section>

        <section className={`online-queue online-queue--${statusInfo.tone}`} role="status" aria-live="polite">
          <span className="online-queue__signal" aria-hidden="true" />
          <div className="online-queue__copy"><strong>{statusInfo.title}</strong><small>{statusInfo.detail}</small></div>
          <span className="online-queue__protocol">SERVER AUTH · v1</span>
        </section>

        <div className="online-actions">
          <button type="button" className="online-primary" onClick={joinMatchmaking} disabled={isBusy}>
            <span>{isBusy ? 'Aguardando oponente' : 'Entrar na fila PvP'}</span><b aria-hidden="true">↗</b>
          </button>
          {isBusy ? <button type="button" className="online-cancel" onClick={returnToMenu}>Cancelar e voltar</button> : null}
        </div>

        <footer className="online-footer">PARTIDAS VALIDADAS NO SERVIDOR <span /> SEM ACESSO À MÃO DO OPONENTE</footer>
      </div>
    </main>
  );
}
