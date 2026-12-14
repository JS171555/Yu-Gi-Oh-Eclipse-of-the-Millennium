import { useEffect, useMemo, useState } from 'react';
import { useCollectionStore } from '../store/collectionStore';
import { useGameStore } from '../store/gameStore';
import { ArrowLeft, Check, Layers, Shield, Sparkles, Swords, Wifi, X } from '../ui/icons';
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
          <div className="online-header__meta" aria-label="Modo de jogo">
            <span className="online-header__live"><i aria-hidden="true" /> AO VIVO</span>
            <span className="online-header__divider" aria-hidden="true" />
            <span>DUEL NETWORK</span>
          </div>
          <h1 id="online-title" className="screen-title online-title">PvP ONLINE</h1>
        </header>

        <section className="online-hero" aria-labelledby="online-title">
          <div className="online-hero__eyebrow"><Swords size={15} aria-hidden="true" /> DUELISTAS REAIS <span aria-hidden="true">/</span> PARTIDA COMPETITIVA</div>
          <p className="online-hero__lead">Prepare o seu deck. Encontre um adversário. Escreva o próximo capítulo do duelo.</p>
          <div className="online-beta-notice" role="note">
            <span className="online-beta-notice__dot" aria-hidden="true" />
            <span>PvP Online em fase de testes</span>
          </div>
        </section>

        <section className="online-content" aria-label="Acesso ao duelo online">
          <article className="online-card online-card--identity">
            <div className="online-card__heading">
              <span className="online-card__icon online-card__icon--gold" aria-hidden="true"><Sparkles size={17} /></span>
              <div><p className="online-card__eyebrow">01 / IDENTIDADE</p><h2>Seu duelista</h2></div>
            </div>
            <label className="online-field" htmlFor="online-name">
              <span>Nome exibido na arena</span>
              <div className="online-input-wrap"><input id="online-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} placeholder="Duelista" /><small>{name.length}/24</small></div>
            </label>
            <p className="online-card__hint">Este nome ficará visível para o seu oponente durante a partida.</p>
          </article>

          <article className="online-card online-card--deck">
            <div className="online-card__heading">
              <span className="online-card__icon online-card__icon--blue" aria-hidden="true"><Layers size={17} /></span>
              <div><p className="online-card__eyebrow">02 / PREPARAÇÃO</p><h2>Deck ativo</h2></div>
              <span className="online-deck-status__ok"><Check size={13} aria-hidden="true" /> PRONTO</span>
            </div>
            <div className="online-deck-status">
              <div className="online-deck-status__seal" aria-hidden="true"><Shield size={19} /></div>
              <div><strong>Deck do laboratório</strong><small>{deckLabel} · usado exatamente como salvo</small></div>
            </div>
            <button type="button" className="online-secondary" onClick={onOpenDeck}>Editar deck antes de duelar <span aria-hidden="true">↗</span></button>
          </article>
        </section>

        <section className={`online-queue online-queue--${statusInfo.tone}`} role="status" aria-live="polite">
          <span className="online-queue__signal" aria-hidden="true"><Wifi size={15} /></span>
          <div className="online-queue__copy"><small>STATUS DA CONEXÃO</small><strong>{statusInfo.title}</strong><span>{statusInfo.detail}</span></div>
          <span className="online-queue__line" aria-hidden="true" />
          <span className="online-queue__secure"><Shield size={13} aria-hidden="true" /> SEGURO</span>
        </section>

        <div className="online-actions">
          <button type="button" className={`online-primary${isBusy ? ' online-primary--cancel' : ''}`} onClick={isBusy ? cancelMatchmaking : joinMatchmaking}>
            <span>{isBusy ? 'Cancelar busca' : 'Entrar na fila PvP'}</span><b aria-hidden="true">{isBusy ? <X size={19} /> : <Swords size={18} />}</b>
          </button>
        </div>
        <p className="online-footer"><span aria-hidden="true" /> O servidor protege a sua partida durante reconexões <span aria-hidden="true" /></p>
      </div>
    </main>
  );
}
