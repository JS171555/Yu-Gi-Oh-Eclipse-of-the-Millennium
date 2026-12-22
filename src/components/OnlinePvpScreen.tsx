import { useEffect, useMemo, useRef, useState } from 'react';
import { useRememberedState } from '../ui/useScreenMemory';
import { useCollectionStore } from '../store/collectionStore';
import { useGameStore } from '../store/gameStore';
import { useAuthStore } from '../store/authStore';
import { ArrowLeft, Check, Globe, Search, Sparkles } from '../ui/icons';
import { readPvpPlayerName, savePvpPlayerName } from '../ui/pvpStorage';
import { supabase } from '../lib/supabase';
import { RankedPanel } from './ranked/RankedPanel';
import { useRankedStore } from '../ranked/rankedStore';

const CONNECT_FADE_MS = 360;

/** Tempo decorrido em mm:ss, atualizado a cada 250 ms enquanto montado. */
function useElapsed(): string {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const timer = window.setInterval(() => setSeconds(Math.floor((performance.now() - start) / 1000)), 250);
    return () => window.clearInterval(timer);
  }, []);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

/** Fase de conexão: só um contador de tempo, sem rótulos nem ícones. Some com fade quando a busca começa. */
function ConnectingTimer({ leaving, onCancel }: { leaving: boolean; onCancel: () => void }) {
  const elapsed = useElapsed();
  return (
    <main className={`online-screen online-connect${leaving ? ' is-leaving' : ''}`} data-testid="online-connecting" aria-hidden={leaving || undefined}>
      <div className="online-screen__backdrop" aria-hidden="true" />
      <div className="online-screen__grid" aria-hidden="true" />
      <section className="online-connect__body" aria-label="Tempo decorrido">
        <p className="online-connect__time" role="timer" aria-live="off">{elapsed}</p>
        <span className="online-connect__line" aria-hidden="true" />
        <button type="button" className="online-search-state__cancel" onClick={onCancel} disabled={leaving}>Cancelar</button>
      </section>
    </main>
  );
}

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
  const [name, setName] = useRememberedState('online', 'name', readPvpPlayerName);
  // Casual/Ranqueado fica como o jogador deixou ao voltar do Editor de Deck.
  const [mode, setMode] = useRememberedState<'normal' | 'ranked'>('online', 'mode', 'normal');
  // Abrir o Editor de Deck não pode cancelar a fila/conexão: ao voltar, a tela deve estar como foi deixada.
  const keepSessionRef = useRef(false);
  const [rankedError, setRankedError] = useState<string | null>(null);
  const [searchMode, setSearchMode] = useState<'normal' | 'ranked'>('normal');
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const seasonClosing = useRankedStore((st) => st.season?.status === 'closing');
  const statusInfo = statusCopy(status);
  const deckLabel = useMemo(() => `${deck.length} / 40 cartas`, [deck.length]);
  const isBusy = status === 'waiting' || status === 'connecting' || status === 'matched' || status.includes('disconnected');
  const isSearching = status === 'waiting';
  const isConnecting = status === 'connecting';
  // Ao sair de "connecting" o contador permanece por um instante, esmaecendo sobre a tela de busca.
  const [connectGhost, setConnectGhost] = useState(false);
  const wasConnecting = useRef(false);
  useEffect(() => {
    if (isConnecting) { wasConnecting.current = true; setConnectGhost(false); return undefined; }
    if (!wasConnecting.current) return undefined;
    wasConnecting.current = false;
    setConnectGhost(true);
    const timer = window.setTimeout(() => setConnectGhost(false), CONNECT_FADE_MS);
    return () => window.clearTimeout(timer);
  }, [isConnecting]);

  useEffect(() => () => {
    if (keepSessionRef.current) return;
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

  if (isConnecting) return <ConnectingTimer leaving={false} onCancel={cancelMatchmaking} />;

  if (isSearching) {
    return (
      <>
      {connectGhost ? <ConnectingTimer leaving onCancel={cancelMatchmaking} /> : null}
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
      </>
    );
  }

  const ranked = mode === 'ranked';
  const deckReady = deck.length === 40;
  const shownStatus = ranked && rankedError ? { title: rankedError, detail: '', tone: 'warning' as const } : statusInfo;
  const ctaDisabled = !isBusy && ranked && (!userId || seasonClosing);

  return (
    <main className="online-screen" data-testid="online-pvp-screen">
      <div className="online-screen__backdrop" aria-hidden="true" />
      <div className="online-screen__grid" aria-hidden="true" />
      <div className="online-shell pvp-shell">
        <header className="screen-header online-header pvp-header">
          <button type="button" className="online-back btn-menu-return screen-return" onClick={returnToMenu} aria-label="Voltar ao menu">
            <ArrowLeft size={18} aria-hidden="true" /> <span>Voltar ao menu</span>
          </button>
          <div className="pvp-title" aria-labelledby="online-title">
            <h1 id="online-title" className="screen-title online-title">PVP ONLINE</h1>
            <span className="pvp-beta" role="note"><i aria-hidden="true" />PvP Online em fase de testes</span>
          </div>
        </header>

        <div className="pvp-modes" role="tablist" aria-label="Modo de PvP">
          <button type="button" role="tab" aria-selected={!ranked} className={`pvp-mode${!ranked ? ' is-active' : ''}`} onClick={() => setMode('normal')} disabled={isBusy}>Casual</button>
          <button type="button" role="tab" aria-selected={ranked} className={`pvp-mode${ranked ? ' is-active' : ''}`} onClick={() => setMode('ranked')} disabled={isBusy}>Ranqueado</button>
        </div>

        <section className="pvp-stage" aria-label={ranked ? 'PvP ranqueado' : 'PvP casual'}>
          {ranked ? (
            userId ? <RankedPanel userId={userId} displayName={name.trim() || 'Duelista'} /> : <p className="ranked-muted pvp-notice" role="alert">Entre na sua conta para acessar o ranqueado.</p>
          ) : (
            <div className="pvp-casual">
              <img className="pvp-casual__art" src="/assets/pvp/casual-duel-cards.webp" width={420} height={371} alt="" aria-hidden="true" decoding="async" draggable={false} />
              <h2>Duelo casual</h2>
              <p>Enfrente jogadores online com o seu deck. Não altera o ranking.</p>
            </div>
          )}
        </section>

        <footer className="pvp-dock" aria-label="Preparar duelo">
          <div className="pvp-setup">
            <label className="pvp-field" htmlFor="online-name">
              <span>Duelista</span>
              <input id="online-name" value={name} maxLength={24} disabled={isBusy} onChange={(event) => setName(event.target.value)} onBlur={persistName} placeholder="Duelista" autoComplete="nickname" />
            </label>
            <button type="button" className={`pvp-deck${deckReady ? '' : ' is-warning'}`} onClick={() => { persistName(); keepSessionRef.current = true; onOpenDeck(); }} aria-label={`Deck ativo, ${deckLabel}. Editar deck`}>
              <span className="pvp-deck__label">Deck ativo</span>
              <strong>{deckLabel}{deckReady ? <Check size={14} strokeWidth={2.4} aria-hidden="true" /> : null}</strong>
              <small>Editar <span aria-hidden="true">↗</span></small>
            </button>
          </div>

          <p className={`pvp-status pvp-status--${shownStatus.tone}`} role="status" aria-live="polite">
            <Globe size={15} strokeWidth={1.7} aria-hidden="true" />
            <span><strong>{shownStatus.title}</strong>{shownStatus.tone !== 'idle' && shownStatus.detail ? <small>{shownStatus.detail}</small> : null}</span>
          </p>

          <button type="button" className={`online-primary pvp-cta${isBusy ? ' online-primary--cancel' : ''}`} disabled={ctaDisabled} onClick={isBusy ? cancelMatchmaking : ranked ? () => void joinRanked() : joinMatchmaking}>
            <span data-action-label={!isBusy && !ranked ? 'Entrar na fila PvP' : undefined}>{isBusy ? 'Cancelar' : ranked ? 'Jogar ranqueado' : 'Entrar'}</span>
          </button>
        </footer>
      </div>
    </main>
  );
}
