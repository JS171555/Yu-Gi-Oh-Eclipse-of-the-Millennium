import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock, Copy, Inbox, RefreshCw, Search, Swords, UserPlus, Users, X } from '../../ui/icons';
import { shouldReduceMotion } from '../../store/settingsStore';
import { useAuthStore } from '../../store/authStore';
import { useGameStore } from '../../store/gameStore';
import { formatPublicId, friendsErrorText, looksLikePublicId, searchPlayers, type FriendEntry, type FriendRequest, type SearchResult } from '../../friends/friendsApi';
import { selectPendingRequestCount, useFriendsStore } from '../../friends/friendsStore';
import { FriendAvatar, STATUS_LABEL, TierTag, type FriendStatus } from './friendUi';

type Tab = 'friends' | 'requests' | 'add';

/** Tela de Amigos: lista (online primeiro), pedidos e busca de jogadores, tudo com persistência real no Supabase. */
export function FriendsScreen({ onBack, onOpenProfile }: { onBack: () => void; onOpenProfile: (publicId: string) => void }) {
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<number | null>(null);
  const [tab, setTab] = useState<Tab>('friends');
  const user = useAuthStore((s) => s.user);
  const friends = useFriendsStore((s) => s.friends);
  const requests = useFriendsStore((s) => s.requests);
  const invites = useFriendsStore((s) => s.invites);
  const presence = useFriendsStore((s) => s.presence);
  const myPublicId = useFriendsStore((s) => s.myPublicId);
  const loaded = useFriendsStore((s) => s.loaded);
  const error = useFriendsStore((s) => s.error);
  const notice = useFriendsStore((s) => s.notice);
  const pending = useFriendsStore(selectPendingRequestCount);
  const refresh = useFriendsStore((s) => s.refresh);
  const dismissNotice = useFriendsStore((s) => s.dismissNotice);
  const busy = useGameStore((s) => Boolean(s.game) || s.online);
  const [copied, setCopied] = useState(false);

  useEffect(() => () => { if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current); }, []);
  useEffect(() => { useFriendsStore.setState({ screenOpen: true }); return () => useFriendsStore.setState({ screenOpen: false }); }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(dismissNotice, 3800);
    return () => window.clearTimeout(timer);
  }, [notice, dismissNotice]);

  function handleBack() {
    if (leaving) return;
    setLeaving(true);
    leaveTimer.current = window.setTimeout(onBack, shouldReduceMotion() ? 0 : 220);
  }
  async function copyId() {
    if (!myPublicId) return;
    try { await navigator.clipboard.writeText(myPublicId); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* sem permissão de área de transferência */ }
  }

  const statusOf = (publicId: string): FriendStatus => presence[publicId] ?? 'offline';
  const sorted = useMemo(() => {
    const rank = (s: FriendStatus) => (s === 'online' ? 0 : s === 'in-duel' ? 1 : 2);
    return [...friends].sort((a, b) => rank(statusOf(a.publicId)) - rank(statusOf(b.publicId)) || a.name.localeCompare(b.name, 'pt-BR'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [friends, presence]);
  const onlineList = sorted.filter((f) => statusOf(f.publicId) !== 'offline');
  const offlineList = sorted.filter((f) => statusOf(f.publicId) === 'offline');
  const invitePending = invites.length > 0;

  return (
    <main className={`profile-screen friends-screen${leaving ? ' is-leaving' : ''}`} data-testid="friends-screen" aria-labelledby="friends-title">
      <div className="profile-screen__backdrop" aria-hidden="true" />
      <div className="profile-shell">
        <header className="screen-header profile-header">
          <button type="button" className="btn-ghost btn-menu-return screen-return" onClick={handleBack} disabled={leaving} aria-label="Voltar ao menu">
            <ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Voltar ao menu</span>
          </button>
          <h1 id="friends-title" className="screen-title profile-heading"><span>AMIGOS</span></h1>
        </header>

        {!user ? (
          <section className="profile-card friends-empty" data-testid="friends-guest">
            <Users size={30} strokeWidth={1.3} aria-hidden="true" />
            <p>Entre na sua conta para adicionar amigos, ver quem está online e desafiar para duelos.</p>
          </section>
        ) : (
          <>
            <section className="profile-card friends-id" aria-label="Seu ID de jogador">
              <div>
                <p className="friends-id__label">Seu ID de jogador</p>
                <strong className="friends-id__value" data-testid="friends-my-id">{myPublicId ? formatPublicId(myPublicId) : '········'}</strong>
              </div>
              <button type="button" className="friends-btn" onClick={() => void copyId()} disabled={!myPublicId} data-testid="friends-copy-id">
                {copied ? <Check size={15} strokeWidth={2.2} aria-hidden="true" /> : <Copy size={15} strokeWidth={1.8} aria-hidden="true" />}
                <span>{copied ? 'Copiado' : 'Copiar'}</span>
              </button>
            </section>

            <nav className="friends-tabs" role="tablist" aria-label="Seções de amigos">
              {([['friends', 'Amigos', friends.length], ['requests', 'Pedidos', pending], ['add', 'Adicionar', 0]] as const).map(([id, label, count]) => (
                <button key={id} type="button" role="tab" aria-selected={tab === id} className={`friends-tab${tab === id ? ' is-active' : ''}`} onClick={() => setTab(id)} data-testid={`friends-tab-${id}`}>
                  <span>{label}</span>
                  {count > 0 ? <b className={id === 'requests' ? 'is-alert' : undefined}>{count}</b> : null}
                </button>
              ))}
            </nav>

            {error && loaded ? (
              <div className="profile-card friends-state is-error" role="alert">
                <p>{error}</p>
                <button type="button" className="friends-btn" onClick={() => void refresh()}><RefreshCw size={15} aria-hidden="true" /> Tentar novamente</button>
              </div>
            ) : null}

            {tab === 'friends' ? (
              !loaded ? <FriendSkeleton /> : friends.length === 0 ? (
                <section className="profile-card friends-empty" data-testid="friends-empty">
                  <Users size={30} strokeWidth={1.3} aria-hidden="true" />
                  <p>Você ainda não tem amigos. Procure alguém pelo nome ou ID e envie um pedido.</p>
                  <button type="button" className="friends-btn is-primary" onClick={() => setTab('add')}><UserPlus size={16} aria-hidden="true" /> Adicionar amigos</button>
                </section>
              ) : (
                <>
                  <FriendGroup title="Online" count={onlineList.length} tone="online" friends={onlineList} statusOf={statusOf} onOpenProfile={onOpenProfile} canChallenge={!busy && !invitePending} emptyText="Nenhum amigo online agora." />
                  <FriendGroup title="Offline" count={offlineList.length} tone="offline" friends={offlineList} statusOf={statusOf} onOpenProfile={onOpenProfile} canChallenge={false} />
                </>
              )
            ) : null}
            {tab === 'requests' ? <RequestsPanel requests={requests} loaded={loaded} onOpenProfile={onOpenProfile} /> : null}
            {tab === 'add' ? <AddPanel onOpenProfile={onOpenProfile} /> : null}
          </>
        )}
      </div>
      {notice ? (
        <div className={`friends-toast is-${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'} key={notice.id} data-testid="friends-toast">
          {notice.kind === 'success' ? <Check size={16} strokeWidth={2.2} aria-hidden="true" /> : <X size={16} strokeWidth={2.2} aria-hidden="true" />}
          <span>{notice.text}</span>
        </div>
      ) : null}
    </main>
  );
}

function FriendSkeleton() {
  return (
    <section className="profile-card friends-list" aria-busy="true" aria-label="Carregando amigos">
      {[0, 1, 2].map((i) => <div key={i} className="friend-row is-skeleton"><span className="friend-avatar" /><span className="friend-row__lines"><i /><i /></span></div>)}
    </section>
  );
}

export function FriendGroup({ title, count, tone, friends, statusOf, onOpenProfile, canChallenge, emptyText }: {
  title: string; count: number; tone: 'online' | 'offline'; friends: FriendEntry[]; statusOf: (id: string) => FriendStatus; onOpenProfile: (id: string) => void; canChallenge: boolean; emptyText?: string;
}) {
  const challenge = useFriendsStore((s) => s.challenge);
  const [sending, setSending] = useState<string | null>(null);
  if (count === 0 && !emptyText) return null;
  return (
    <section className="profile-card friends-list" aria-label={`${title} (${count})`} data-testid={`friends-group-${tone}`}>
      <h3 className={`profile-card__label friends-group is-${tone}`}><span className="friends-group__title"><i aria-hidden="true" />{title}</span><span>{count}</span></h3>
      {count === 0 ? <p className="profile-muted">{emptyText}</p> : (
        <ul>
          {friends.map((friend) => {
            const status = statusOf(friend.publicId);
            return (
              <li key={friend.publicId} className="friend-row" data-testid="friend-row">
                <button type="button" className="friend-row__main" onClick={() => onOpenProfile(friend.publicId)} aria-label={`Ver perfil de ${friend.name}`}>
                  <FriendAvatar avatar={friend.avatar} status={status} />
                  <span className="friend-row__lines">
                    <strong>{friend.name}</strong>
                    <small><span className="friend-row__id">{formatPublicId(friend.publicId)}</span><em className={`is-${status}`}>{STATUS_LABEL[status]}</em></small>
                  </span>
                  <TierTag tier={friend.tier} stars={friend.stars} />
                </button>
                <div className="friend-row__actions">
                  {status === 'offline' ? null : <button type="button" className="friends-btn is-accent" disabled={!canChallenge || status !== 'online' || sending === friend.publicId}
                    title={status === 'online' ? 'Desafiar para um duelo' : status === 'in-duel' ? 'Seu amigo está em duelo' : 'Seu amigo está offline'}
                    aria-label={`Desafiar ${friend.name}`} onClick={async () => { setSending(friend.publicId); await challenge(friend.publicId); setSending(null); }} data-testid="friend-challenge">
                    <Swords size={16} strokeWidth={1.8} aria-hidden="true" /><span className="friends-btn__text">Desafiar</span>
                  </button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function RequestsPanel({ requests, loaded, onOpenProfile }: { requests: FriendRequest[]; loaded: boolean; onOpenProfile: (id: string) => void }) {
  const respond = useFriendsStore((s) => s.respondRequest);
  const cancel = useFriendsStore((s) => s.cancelRequest);
  const [working, setWorking] = useState<string | null>(null);
  if (!loaded) return <FriendSkeleton />;
  const incoming = requests.filter((r) => r.direction === 'incoming');
  const outgoing = requests.filter((r) => r.direction === 'outgoing');
  if (requests.length === 0) {
    return <section className="profile-card friends-empty" data-testid="requests-empty"><Inbox size={30} strokeWidth={1.3} aria-hidden="true" /><p>Nenhum pedido de amizade pendente.</p></section>;
  }
  const run = async (id: string, work: () => Promise<boolean>) => { setWorking(id); await work(); setWorking(null); };
  const row = (request: FriendRequest, actions: React.ReactNode) => (
    <li key={request.id} className="friend-row" data-testid={`request-${request.direction}`}>
      <button type="button" className="friend-row__main" onClick={() => onOpenProfile(request.publicId)} aria-label={`Ver perfil de ${request.name}`}>
        <FriendAvatar avatar={request.avatar} />
        <span className="friend-row__lines"><strong>{request.name}</strong><small><span className="friend-row__id">{formatPublicId(request.publicId)}</span></small></span>
        <TierTag tier={request.tier} stars={request.stars} />
      </button>
      <div className="friend-row__actions">{actions}</div>
    </li>
  );
  return (
    <>
      {incoming.length ? (
        <section className="profile-card friends-list" aria-label="Pedidos recebidos">
          <h3 className="profile-card__label friends-group"><span className="friends-group__title">Recebidos</span><span>{incoming.length}</span></h3>
          <ul>{incoming.map((r) => row(r, (
            <>
              <button type="button" className="friends-btn is-primary" disabled={working === r.id} onClick={() => void run(r.id, () => respond(r.id, true))} data-testid="request-accept" aria-label={`Aceitar pedido de ${r.name}`}><Check size={16} strokeWidth={2.2} aria-hidden="true" /><span className="friends-btn__text">Aceitar</span></button>
              <button type="button" className="friends-btn" disabled={working === r.id} onClick={() => void run(r.id, () => respond(r.id, false))} data-testid="request-decline" aria-label={`Recusar pedido de ${r.name}`}><X size={16} strokeWidth={2} aria-hidden="true" /><span className="friends-btn__text">Recusar</span></button>
            </>
          )))}</ul>
        </section>
      ) : null}
      {outgoing.length ? (
        <section className="profile-card friends-list" aria-label="Pedidos enviados">
          <h3 className="profile-card__label friends-group"><span className="friends-group__title">Enviados</span><span>{outgoing.length}</span></h3>
          <ul>{outgoing.map((r) => row(r, (
            <button type="button" className="friends-btn" disabled={working === r.id} onClick={() => void run(r.id, () => cancel(r.id))} data-testid="request-cancel" aria-label={`Cancelar pedido para ${r.name}`}><X size={16} strokeWidth={2} aria-hidden="true" /><span className="friends-btn__text">Cancelar pedido</span></button>
          )))}</ul>
        </section>
      ) : null}
    </>
  );
}

function AddPanel({ onOpenProfile }: { onOpenProfile: (id: string) => void }) {
  const send = useFriendsStore((s) => s.sendRequest);
  const respondRequest = useFriendsStore((s) => s.respondRequest);
  const requests = useFriendsStore((s) => s.requests);
  const myPublicId = useFriendsStore((s) => s.myPublicId);
  const [query, setQuery] = useState('');
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'done' | 'error'; results: SearchResult[]; message?: string }>({ status: 'idle', results: [] });
  const [working, setWorking] = useState<string | null>(null);
  const seq = useRef(0);
  const friendsVersion = useFriendsStore((s) => s.friends.length + s.requests.length);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) { seq.current += 1; setState({ status: 'idle', results: [] }); return undefined; }
    const mine = ++seq.current;
    setState((s) => ({ ...s, status: 'loading' }));
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchPlayers(trimmed);
        if (mine === seq.current) setState({ status: 'done', results });
      } catch (cause) {
        if (mine === seq.current) setState({ status: 'error', results: [], message: friendsErrorText(cause) });
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query, friendsVersion]);

  const run = async (id: string, work: () => Promise<boolean>) => { setWorking(id); await work(); setWorking(null); };
  const trimmed = query.trim();
  const isOwnId = looksLikePublicId(trimmed) && myPublicId !== null && trimmed.toUpperCase().replace(/[^A-Z0-9]/g, '') === myPublicId;

  return (
    <section className="profile-card friends-add" aria-label="Adicionar amigos">
      <label className="friends-search">
        <Search size={17} strokeWidth={1.7} aria-hidden="true" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nome ou ID do jogador" maxLength={40} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label="Buscar jogador" data-testid="friends-search-input" />
        {query ? <button type="button" className="friends-search__clear" onClick={() => setQuery('')} aria-label="Limpar busca"><X size={15} aria-hidden="true" /></button> : null}
      </label>
      {isOwnId ? <p className="profile-muted friends-hint">Este é o seu próprio ID. Compartilhe-o com seus amigos para que eles encontrem você.</p> : null}
      {state.status === 'idle' && !isOwnId ? <p className="profile-muted friends-hint">Digite pelo menos 2 letras do nome ou o ID completo (ex.: <b>ABCD-2345</b>).</p> : null}
      {state.status === 'loading' ? <p className="profile-muted friends-hint" aria-busy="true">Buscando…</p> : null}
      {state.status === 'error' ? <p className="profile-muted friends-hint is-error" role="alert">{state.message}</p> : null}
      {state.status === 'done' && state.results.length === 0 && !isOwnId ? <p className="profile-muted friends-hint" data-testid="search-empty">Nenhum jogador encontrado para “{trimmed}”.</p> : null}
      {state.results.length ? (
        <ul>
          {state.results.map((result) => {
            const incomingRequest = requests.find((r) => r.direction === 'incoming' && r.publicId === result.publicId);
            return (
              <li key={result.publicId} className="friend-row" data-testid="search-result">
                <button type="button" className="friend-row__main" onClick={() => onOpenProfile(result.publicId)} aria-label={`Ver perfil de ${result.name}`}>
                  <FriendAvatar avatar={result.avatar} />
                  <span className="friend-row__lines"><strong>{result.name}</strong><small><span className="friend-row__id">{formatPublicId(result.publicId)}</span></small></span>
                  <TierTag tier={result.tier} stars={result.stars} />
                </button>
                <div className="friend-row__actions">
                  {result.relation === 'friend' ? <span className="friends-pill is-ok" title="Vocês são amigos"><Check size={14} strokeWidth={2.2} aria-hidden="true" /><span className="friends-btn__text">Amigos</span></span> : null}
                  {result.relation === 'outgoing' ? <span className="friends-pill" title="Pedido enviado"><Clock size={14} strokeWidth={1.8} aria-hidden="true" /><span className="friends-btn__text">Pedido enviado</span></span> : null}
                  {result.relation === 'incoming' && incomingRequest ? (
                    <button type="button" className="friends-btn is-primary" disabled={working === result.publicId} aria-label={`Aceitar pedido de ${result.name}`} onClick={() => void run(result.publicId, () => respondRequest(incomingRequest.id, true))}><Check size={16} strokeWidth={2.2} aria-hidden="true" /><span className="friends-btn__text">Aceitar</span></button>
                  ) : null}
                  {result.relation === 'incoming' && !incomingRequest ? <span className="friends-pill">Pedido recebido</span> : null}
                  {result.relation === 'none' ? (
                    <button type="button" className="friends-btn is-primary" disabled={working === result.publicId} onClick={() => void run(result.publicId, () => send(result.publicId))} data-testid="search-add" aria-label={`Adicionar ${result.name}`}><UserPlus size={16} strokeWidth={1.8} aria-hidden="true" /><span className="friends-btn__text">Adicionar</span></button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
