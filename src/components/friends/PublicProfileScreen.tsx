import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../../data';
import { ArrowLeft, Check, Clock, Copy, Swords, UserMinus, UserPlus } from '../../ui/icons';
import { shouldReduceMotion } from '../../store/settingsStore';
import { useGameStore } from '../../store/gameStore';
import { getTierConfig } from '../../ranked/rankConfig';
import { winRate, memberSince } from '../../ui/profileStats';
import { RankStars } from '../ranked/RankStars';
import { CardView } from '../CardView';
import { formatPublicId, friendsErrorText, loadPublicProfile, type PublicProfile } from '../../friends/friendsApi';
import { useFriendsStore } from '../../friends/friendsStore';
import { avatarSrc, STATUS_LABEL } from './friendUi';

const cardExists = (id: number): boolean => { try { return Boolean(db.getCard(id)); } catch { return false; } };

/**
 * Perfil público de outro jogador: SOMENTE LEITURA. Usa a mesma estrutura visual do perfil próprio, mas os
 * dados vêm de uma função do banco que só devolve campos públicos (nunca e-mail, inventário ou id de autenticação).
 */
export function PublicProfileScreen({ publicId, onBack }: { publicId: string; onBack: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<number | null>(null);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const [errorText, setErrorText] = useState('');
  const [working, setWorking] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [copied, setCopied] = useState(false);
  const presence = useFriendsStore((s) => s.presence[publicId]);
  const friendsVersion = useFriendsStore((s) => `${s.friends.length}:${s.requests.length}`);
  const requests = useFriendsStore((s) => s.requests);
  const invites = useFriendsStore((s) => s.invites);
  const store = useFriendsStore.getState;
  const busy = useGameStore((s) => Boolean(s.game) || s.online);
  const notice = useFriendsStore((s) => s.notice);
  const dismissNotice = useFriendsStore((s) => s.dismissNotice);

  const load = useCallback(async () => {
    try {
      const next = await loadPublicProfile(publicId);
      if (!next) { setState('missing'); return; }
      setProfile(next);
      setState('ready');
    } catch (cause) {
      setErrorText(friendsErrorText(cause));
      setState('error');
    }
  }, [publicId]);
  useEffect(() => { void load(); }, [load, friendsVersion]);
  useEffect(() => () => { if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current); }, []);
  useEffect(() => { useFriendsStore.setState({ screenOpen: true }); return () => useFriendsStore.setState({ screenOpen: false }); }, []);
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
  async function act(work: () => Promise<boolean>) {
    setWorking(true);
    await work();
    setWorking(false);
    await load();
  }
  async function copyId() {
    try { await navigator.clipboard.writeText(publicId); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* sem permissão */ }
  }

  const tier = profile?.tier ? getTierConfig(profile.tier as 1 | 2 | 3 | 4 | 5 | 6) : null;
  const status = presence ?? 'offline';
  const incomingRequest = requests.find((r) => r.direction === 'incoming' && r.publicId === publicId);
  const outgoingRequest = requests.find((r) => r.direction === 'outgoing' && r.publicId === publicId);
  const favorites = (profile?.favorites ?? []).filter(cardExists);
  const since = profile ? memberSince(profile.memberSince) : null;
  const canChallenge = profile?.relation === 'friend' && status === 'online' && !busy && invites.length === 0;

  return (
    <main className={`profile-screen friends-screen${leaving ? ' is-leaving' : ''}`} data-testid="public-profile-screen" aria-labelledby="public-profile-title">
      <div className="profile-screen__backdrop" aria-hidden="true" />
      <div className="profile-shell">
        <header className="screen-header profile-header">
          <button type="button" className="btn-ghost btn-menu-return screen-return" onClick={handleBack} disabled={leaving} aria-label="Voltar">
            <ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Voltar</span>
          </button>
          <h1 id="public-profile-title" className="screen-title profile-heading"><span>JOGADOR</span></h1>
        </header>

        {state === 'loading' ? <section className="profile-card friends-state" aria-busy="true"><p className="profile-muted">Carregando perfil…</p></section> : null}
        {state === 'missing' ? <section className="profile-card friends-empty" data-testid="public-profile-missing"><p>Este jogador não foi encontrado.</p></section> : null}
        {state === 'error' ? (
          <section className="profile-card friends-state is-error" role="alert"><p>{errorText}</p><button type="button" className="friends-btn" onClick={() => { setState('loading'); void load(); }}>Tentar novamente</button></section>
        ) : null}

        {state === 'ready' && profile ? (
          <>
            <section className="profile-hero" aria-label="Identidade">
              <span className="profile-avatar is-static">
                <img src={avatarSrc(profile.avatar)} alt="" width={112} height={112} decoding="async" draggable={false} />
                {profile.relation === 'friend' ? <i className={`friend-avatar__dot is-${status}`} role="img" aria-label={STATUS_LABEL[status]} /> : null}
              </span>
              <div className="profile-hero__who">
                <h2 className="profile-name"><span>{profile.name}</span></h2>
                <ul className="profile-chips">
                  {tier ? <li className="profile-chip is-tier" data-tier={tier.key}>{tier.name}</li> : null}
                  <li className="profile-chip is-id">
                    <button type="button" className="friends-idcopy" onClick={() => void copyId()} aria-label="Copiar ID do jogador" data-testid="public-profile-id">
                      {formatPublicId(publicId)}{copied ? <Check size={13} strokeWidth={2.4} aria-hidden="true" /> : <Copy size={13} strokeWidth={1.8} aria-hidden="true" />}
                    </button>
                  </li>
                </ul>
                <p className="profile-since">{profile.relation === 'friend' ? `${STATUS_LABEL[status]} · ` : ''}{since ? `Desde ${since}` : ''}</p>
              </div>
            </section>

            {profile.relation !== 'self' ? (
              <section className="profile-card friends-actions" aria-label="Ações">
                {profile.relation === 'friend' ? (
                  <>
                    <button type="button" className="friends-btn is-primary" disabled={!canChallenge || working} onClick={() => void act(() => store().challenge(publicId))} data-testid="public-profile-challenge"
                      title={status === 'online' ? undefined : status === 'in-duel' ? 'Seu amigo está em duelo' : 'Seu amigo está offline'}>
                      <Swords size={16} strokeWidth={1.8} aria-hidden="true" /> Desafiar para duelo
                    </button>
                    {confirmRemove ? (
                      <span className="friends-confirm">
                        <span>Remover amigo?</span>
                        <button type="button" className="friends-btn is-danger" disabled={working} onClick={() => void act(async () => { const ok = await store().remove(publicId); if (ok) handleBack(); return ok; })} data-testid="public-profile-remove-confirm">Remover</button>
                        <button type="button" className="friends-btn" onClick={() => setConfirmRemove(false)}>Cancelar</button>
                      </span>
                    ) : (
                      <button type="button" className="friends-btn" onClick={() => setConfirmRemove(true)} data-testid="public-profile-remove"><UserMinus size={15} strokeWidth={1.8} aria-hidden="true" /> Remover amigo</button>
                    )}
                  </>
                ) : null}
                {profile.relation === 'none' ? <button type="button" className="friends-btn is-primary" disabled={working} onClick={() => void act(() => store().sendRequest(publicId))} data-testid="public-profile-add"><UserPlus size={16} strokeWidth={1.8} aria-hidden="true" /> Adicionar amigo</button> : null}
                {profile.relation === 'outgoing' ? (
                  <button type="button" className="friends-btn" disabled={working || !outgoingRequest} onClick={() => outgoingRequest && void act(() => store().cancelRequest(outgoingRequest.id))}><Clock size={15} strokeWidth={1.8} aria-hidden="true" /> Cancelar pedido enviado</button>
                ) : null}
                {profile.relation === 'incoming' ? (
                  <>
                    <button type="button" className="friends-btn is-primary" disabled={working || !incomingRequest} onClick={() => incomingRequest && void act(() => store().respondRequest(incomingRequest.id, true))}><Check size={16} strokeWidth={2.2} aria-hidden="true" /> Aceitar pedido</button>
                    <button type="button" className="friends-btn" disabled={working || !incomingRequest} onClick={() => incomingRequest && void act(() => store().respondRequest(incomingRequest.id, false))}>Recusar</button>
                  </>
                ) : null}
              </section>
            ) : null}

            <section className="profile-card profile-card--wide profile-rank" aria-labelledby="pp-rank-title" data-testid="public-profile-rank">
              <h3 id="pp-rank-title" className="profile-card__label">PvP Ranqueado</h3>
              {tier && profile.stars ? (
                <div className="profile-rank__top">
                  <span className="profile-rank__emblem-wrap" data-tier={tier.key}>
                    <img className="profile-rank__emblem" src={`/assets/ranked/rank-${tier.key}.webp`} alt="" width={88} height={85} decoding="async" draggable={false} />
                  </span>
                  <div className="profile-rank__info">
                    <strong className="profile-rank__tier" data-tier={tier.key}>{tier.name}</strong>
                    <RankStars stars={profile.stars} size={20} />
                  </div>
                </div>
              ) : <p className="profile-muted">Este jogador ainda não disputou o ranqueado.</p>}
            </section>

            <section className="profile-card profile-card--wide profile-perf" aria-labelledby="pp-perf-title" data-testid="public-profile-stats">
              <div className="profile-card__head"><h3 id="pp-perf-title" className="profile-card__label">Desempenho</h3></div>
              <div className="profile-perf__split">
                <div className="profile-perf__side"><strong>{profile.wins}</strong><span>Vitórias</span></div>
                <div className="profile-perf__rate"><strong>{winRate(profile.wins, profile.totalMatches)}<small>%</small></strong><span>aproveitamento</span></div>
                <div className="profile-perf__side is-end"><strong>{profile.losses}</strong><span>Derrotas</span></div>
              </div>
              <div className="profile-perf__bar" aria-hidden="true"><i style={{ flexGrow: profile.wins }} /><b style={{ flexGrow: profile.losses }} /></div>
              <dl className="profile-perf__stats is-three">
                <div><dd>{profile.totalMatches}</dd><dt>Partidas</dt></div>
                <div><dd>{profile.seasonWins}<em>V</em> {profile.seasonLosses}<em>D</em></dd><dt>Temporada</dt></div>
                <div><dd>{profile.seasonXp.toLocaleString('pt-BR')}</dd><dt>XP da temporada</dt></div>
              </dl>
            </section>

            <section className="profile-card profile-card--wide" aria-labelledby="pp-fav-title" data-testid="public-profile-favorites">
              <h3 id="pp-fav-title" className="profile-card__label">Cartas favoritas</h3>
              {favorites.length === 0 ? <p className="profile-muted">Nenhuma carta favorita escolhida.</p> : (
                <ul className="profile-favs">
                  {favorites.map((id) => <li key={id}><span className="profile-fav is-filled is-static"><CardView cardId={id} showIcons={false} /></span></li>)}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </div>
      {notice ? <div className={`friends-toast is-${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'} key={notice.id}><span>{notice.text}</span></div> : null}
    </main>
  );
}
