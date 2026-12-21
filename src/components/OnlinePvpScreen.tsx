import { useEffect, useMemo, useState } from 'react';
import { useCollectionStore } from '../store/collectionStore';
import { useGameStore } from '../store/gameStore';
import { useAuthStore } from '../store/authStore';
import { ArrowLeft, Globe, Search, Sparkles } from '../ui/icons';
import { readPvpPlayerName, savePvpPlayerName } from '../ui/pvpStorage';
import { supabase } from '../lib/supabase';
import { RankedPanel } from './ranked/RankedPanel';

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
  const dataRevision = useAuthStore((s) => s.dataRevision);
  const syncNow = useAuthStore((s) => s.syncNow);
  const deck = useCollectionStore((s) => s.deck);
  const [name, setName] = useState(readPvpPlayerName);
  const [mode, setMode] = useState<'normal' | 'ranked'>('normal');
  const [rankedError, setRankedError] = useState<string | null>(null);
  const [searchMode, setSearchMode] = useState<'normal' | 'ranked'>('normal');
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const statusInfo = statusCopy(status);
  const deckLabel = useMemo(() => `${deck.length} / 40 cartas`, [deck.length]);
  const isBusy = status === 'waiting' || status === 'connecting' || status === 'matched' || status.includes('disconnected');
  const isSearching = status === 'waiting';

  useEffect(() => () => {
    if (!useGameStore.getState().game) leaveGame();
  }, [leaveGame]);

  // A conta pode terminar a hidratação depois de a tela já estar montada.
  useEffect(() => {
    setName(readPvpPlayerName());
  }, [dataRevision]);

  function persistName(): string {
    const safeName = name.trim() || 'Duelista';
    setName(safeName);
    savePvpPlayerName(safeName);
    void syncNow();
    return safeName;
  }

  function joinMatchmaking() {
    const safeName = persistName();
    setSearchMode('normal');
    startOnline(safeName);
  }

  /** Ranqueado: o servidor valida este token do Supabase; a identidade nunca vem do navegador. */
  async function joinRanked() {
    setRankedError(null);
    const safeName = persistName();
    const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
    const accessToken = data.session?.access_token;
    if (!accessToken) { setRankedError('Entre na sua conta para jogar o ranqueado.'); return; }
    setSearchMode('ranked');
    startOnline(safeName, { accessToken });
  }

  function cancelMatchmaking() {
    leaveGame();
  }

  function returnToMenu() {
    leaveGame();
    onBack();
  }

  if (isSearching) {
    return (
      <main className="online-screen online-screen--searching" data-testid="online-pvp-screen">
        <div className="online-screen__backdrop" aria-hidden="true" />
        <div className="online-screen__grid" aria-hidden="true" />
        <section className="online-search-state" aria-live="polite" aria-label="Procurando adversário">
          <div className="online-search-state__icon search-sparkles" role="img" aria-label="search-sparkles">
            <Search size={88} strokeWidth={1.25} aria-hidden="true" />
            <Sparkles className="online-search-state__sparkles" size={32} strokeWidth={1.4} aria-hidden="true" />
          </div>
          <p className="online-search-state__eyebrow">{searchMode === 'ranked' ? 'PVP RANQUEADO' : 'PVP ONLINE'}</p>
          <h1>Procurando adversário</h1>
          <p className="online-search-state__detail">A aguardar um duelista disponível.</p>
          <button type="button" className="online-search-state__cancel" onClick={cancelMatchmaking}>Cancelar</button>
        </section>
      </main>
    );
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
          <h1 id="online-title" className="screen-title online-title">PVP ONLINE</h1>
        </header>

        <section className="online-hero" aria-labelledby="online-title">
          <div className="online-beta-notice" role="note">
            <span className="online-beta-notice__dot" aria-hidden="true" />
            <span>PvP Online em fase de testes</span>
          </div>
        </section>

        <div className="online-mode" role="tablist" aria-label="Modo de PvP">
          <button type="button" role="tab" aria-selected={mode === 'normal'} className={`online-mode__tab${mode === 'normal' ? ' is-active' : ''}`} onClick={() => setMode('normal')} disabled={isBusy}>PvP Normal</button>
          <button type="button" role="tab" aria-selected={mode === 'ranked'} className={`online-mode__tab${mode === 'ranked' ? ' is-active' : ''}`} onClick={() => setMode('ranked')} disabled={isBusy}>Ranqueado</button>
        </div>

        {mode === 'ranked' ? (
          <>
            <article className="online-card online-card--identity ranked-identity">
              <label className="online-field" htmlFor="online-name">
                <span>Nome exibido no placar</span>
                <input id="online-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} onBlur={persistName} placeholder="Duelista" />
              </label>
            </article>
            {userId ? (
              <RankedPanel userId={userId} displayName={name.trim() || 'Duelista'} deckLabel={deckLabel} statusLabel={statusInfo} busy={isBusy} onJoin={() => void joinRanked()} onCancel={cancelMatchmaking} onOpenDeck={onOpenDeck} authError={rankedError} />
            ) : <p className="ranked-muted" role="alert">Entre na sua conta para acessar o ranqueado.</p>}
          </>
        ) : null}

        {mode === 'normal' ? (<>
        <section className="online-content" aria-label="Acesso ao duelo online">
          <article className="online-card online-card--identity">
            <div className="online-card__heading">
              <h2>Seu duelista</h2>
            </div>
            <label className="online-field" htmlFor="online-name">
              <span>Nome exibido na arena</span>
              <input id="online-name" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} onBlur={persistName} placeholder="Duelista" />
            </label>
          </article>

          <article className="online-card online-card--deck">
            <div className="online-card__heading">
              <h2>Deck ativo</h2>
            </div>
            <div className="online-deck-status">
              <div><strong>Deck do laboratório</strong><small>{deckLabel} · usado exatamente como salvo</small></div>
              <span className="online-deck-status__ok">OK</span>
            </div>
            <button type="button" className="online-secondary" onClick={onOpenDeck}>Editar deck antes de duelar <span aria-hidden="true">↗</span></button>
          </article>
        </section>

        <section className={`online-queue online-queue--${statusInfo.tone}`} role="status" aria-live="polite">
          <Globe className="online-queue__globe" size={18} strokeWidth={1.6} aria-hidden="true" />
          <div className="online-queue__copy"><strong>{statusInfo.title}</strong><small>{statusInfo.detail}</small></div>
        </section>

        <div className="online-actions">
          <button type="button" className={`online-primary${isBusy ? ' online-primary--cancel' : ''}`} onClick={isBusy ? cancelMatchmaking : joinMatchmaking}>
            <span data-action-label={!isBusy ? 'Entrar na fila PvP' : undefined}>{isBusy ? 'Cancelar' : 'Entrar'}</span>
          </button>
        </div>
        </>) : null}

      </div>
    </main>
  );
}
