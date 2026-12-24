import { useEffect, useMemo, type ReactNode } from 'react';
import { useRememberedState } from '../../ui/useScreenMemory';
import { getTierConfig, STARS_PER_TIER } from '../../ranked/rankConfig';
import { isPromotionReady, xpFraction, xpToNext } from '../../ranked/rankProgression';
import { useRankedStore } from '../../ranked/rankedStore';
import type { RankState } from '../../ranked/rankProgression';
import type { LeaderboardRow } from '../../ranked/rankedApi';
import { useProfileStore } from '../../store/profileStore';
import { RankEmblem } from './RankEmblem';
import { FriendAvatar } from '../friends/friendUi';
import type { AvatarId } from '../../ui/profileAvatars';
import { RankStars } from './RankStars';

const MONTHS = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
function seasonLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  const text = MONTHS.format(new Date(Date.UTC(year, month - 1, 1)));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
function daysLeft(endsAt: string): number { return Math.max(0, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 86_400_000)); }

const PODIUM_LABEL = ['Campeão', 'Vice', 'Terceiro'] as const;
const PODIUM_ORDER = [1, 0, 2] as const; // 2º, 1º, 3º: o campeão fica no centro, mais alto

export type PlayerTarget = { me: true } | { publicId: string };
type OpenPlayer = ((target: PlayerTarget) => void) | undefined;

function targetOf(row: LeaderboardRow): PlayerTarget | null {
  if (row.is_me) return { me: true };
  return row.public_id ? { publicId: row.public_id } : null;
}

function PlayerLink({ row, onOpen, className, size, children }: { row: LeaderboardRow; onOpen: OpenPlayer; className: string; size?: number; children?: ReactNode }) {
  const target = onOpen ? targetOf(row) : null;
  const avatar = size ? <FriendAvatar avatar={(row.avatar ?? 'yugi') as AvatarId} size={size} /> : null;
  if (!target || !onOpen) return <span className={className}>{avatar}{children}</span>;
  return (
    <button type="button" className={`${className} is-link`} onClick={() => onOpen(target)} aria-label={`Ver perfil de ${row.display_name}`} data-testid="lb-open-profile">
      {avatar}{children}
    </button>
  );
}

function Podium({ rows, onOpen }: { rows: LeaderboardRow[]; onOpen: OpenPlayer }) {
  return (
    <div className="lb-podium" role="list" aria-label="Três primeiros do ranking">
      {PODIUM_ORDER.map((index) => {
        const row = rows[index];
        if (!row) return <span key={index} className="lb-pod lb-pod--empty" aria-hidden="true" />;
        const tier = getTierConfig(row.tier);
        return (
          <div key={row.rank_position} role="listitem" className={`lb-pod lb-pod--${index + 1}${row.is_me ? ' is-me' : ''}`}>
            <span className="lb-pod__place" role="img" aria-label={PODIUM_ARIA[index]}><img src={`/assets/ranked/medal-${index + 1}.webp`} alt="" width={index === 0 ? 52 : 44} height={index === 0 ? 52 : 44} decoding="async" draggable={false} /></span>
            <RankEmblem tier={row.tier} size={index === 0 ? 'clamp(64px, 19vw, 96px)' : 'clamp(52px, 14vw, 74px)'} className="lb-pod__emblem" loopOnly />
            <PlayerLink row={row} onOpen={onOpen} className="lb-pod__who" size={index === 0 ? 46 : 38}>
              <strong className="lb-pod__name">{row.display_name}{row.is_me ? ' (você)' : ''}</strong>
            </PlayerLink>
            <span className="lb-pod__elo">{tier.name} · {row.stars}★</span>
            <span className="lb-pod__xp">{row.season_xp.toLocaleString('pt-BR')} XP</span>
            <span className="lb-pod__label">{PODIUM_LABEL[index]}</span>
          </div>
        );
      })}
    </div>
  );
}
const PODIUM_ARIA = ['1º lugar', '2º lugar', '3º lugar'] as const;


function LeaderRow({ row, onOpen }: { row: LeaderboardRow; onOpen: OpenPlayer }) {
  const tier = getTierConfig(row.tier);
  return (
    <li className={`lb-row${row.is_me ? ' is-me' : ''}`}>
      <span className="lb-row__pos">{row.rank_position}</span>
      <img src={`/assets/ranked/rank-${tier.key}.webp`} alt={tier.name} width={30} height={29} loading="lazy" decoding="async" />
      <PlayerLink row={row} onOpen={onOpen} className="lb-row__who" size={36}>
        <span className="lb-row__text"><strong>{row.display_name}{row.is_me ? ' (você)' : ''}</strong><small>{tier.name} · {row.stars}★ · {row.season_wins}V/{row.season_losses}D</small></span>
      </PlayerLink>
      <span className="lb-row__xp">{row.season_xp.toLocaleString('pt-BR')}<small>XP</small></span>
    </li>
  );
}

type Tab = 'overview' | 'leaderboard' | 'history';

type Props = { userId: string; displayName: string; onOpenPlayer?: (target: PlayerTarget) => void };

export function RankedPanel({ userId, displayName, onOpenPlayer }: Props) {
  const store = useRankedStore();
  const [tab, setTab] = useRememberedState<Tab>('online', 'rankedTab', 'overview');
  const { profile, season, position, refresh } = store;

  useEffect(() => { void refresh(userId, displayName); }, [userId, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  const state: RankState | null = profile ? { tier: profile.tier as RankState['tier'], stars: profile.stars, xp: profile.xp } : null;
  const tier = state ? getTierConfig(state.tier) : null;
  const ready = state ? isPromotionReady(state) : false;
  const isMax = state?.tier === 6;
  const myAvatar = useProfileStore((s) => s.avatar);
  // Fora do top 10: mostra a linha do próprio jogador com a posição real (dados do servidor).
  const myRow: LeaderboardRow | null = profile && position?.rank && !store.leaderboard.some((row) => row.is_me)
    ? { rank_position: position.rank, display_name: profile.display_name, tier: profile.tier, stars: profile.stars, xp: profile.xp, season_xp: profile.season_xp, season_wins: profile.season_wins, season_losses: profile.season_losses, is_me: true, avatar: myAvatar }
    : null;
  const winRate = useMemo(() => (profile && profile.total_matches ? Math.round((profile.wins / profile.total_matches) * 100) : 0), [profile]);

  if (store.error && !profile) {
    return (
      <section className="ranked-panel ranked-panel--error" role="alert">
        <h2>Ranqueado indisponível</h2>
        <p>{store.error}</p>
        <button type="button" className="ranked-more" onClick={() => void refresh(userId, displayName)}>Tentar novamente</button>
      </section>
    );
  }
  if (!profile || !state || !tier) return <section className="ranked-panel ranked-panel--loading" aria-busy="true"><p>Carregando seu perfil ranqueado…</p></section>;

  return (
    <section className="ranked-panel" aria-label="PvP Ranqueado" data-testid="ranked-panel">
      <div className="ranked-hero">
        <RankEmblem tier={state.tier} size="min(46vw, 230px)" />
        <div className="ranked-hero__info">
          <p className="ranked-hero__eyebrow">{season ? `${seasonLabel(season.season_key)} · ${daysLeft(season.ends_at)} d restantes` : 'Temporada'}</p>
          <h2 className="ranked-hero__tier" data-tier={tier.key}>{tier.name}</h2>
          <RankStars stars={state.stars} size={26} />
          <div className="ranked-xp" role="progressbar" aria-valuemin={0} aria-valuemax={tier.xpPerStar} aria-valuenow={state.xp} aria-label="Progresso de XP">
            <div className="ranked-xp__fill" style={{ width: `${Math.round(xpFraction(state) * 100)}%` }} />
          </div>
          <p className="ranked-xp__label">
            {ready ? (isMax ? 'Elo máximo' : 'Barra cheia: a próxima vitória promove') : `${state.xp} / ${tier.xpPerStar} XP · +${xpToNext(state)} para a próxima estrela`}
          </p>
        </div>
      </div>

      <dl className="ranked-stats">
        <div><dt>Vitórias</dt><dd>{profile.wins}</dd></div>
        <div><dt>Derrotas</dt><dd>{profile.losses}</dd></div>
        <div><dt>Aproveit.</dt><dd>{winRate}%</dd></div>
        <div><dt>Posição</dt><dd>{position?.rank ? `#${position.rank}` : '—'}</dd></div>
      </dl>

      <div className="ranked-tabs" role="tablist" aria-label="Seções do ranqueado">
        {([['overview', 'Resumo'], ['leaderboard', 'Placar'], ['history', 'Histórico']] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`ranked-tab${tab === id ? ' is-active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'overview' ? (
        <div className="ranked-overview">
          <p className="ranked-rules">Vitória <b>+{tier.winXp} XP</b> · Derrota <b>−{tier.lossXp} XP</b> · {STARS_PER_TIER} estrelas e mais uma vitória para promover.</p>
          {store.pastSeasons.length ? (
            <>
              <h3>Temporadas anteriores</h3>
              <ul className="ranked-past">
                {store.pastSeasons.map((row) => (
                  <li key={row.season_key}><span>{seasonLabel(row.season_key)}</span><strong>{getTierConfig(row.tier).name} · {row.stars}★</strong><small>#{row.final_position} · {row.season_wins}V/{row.season_losses}D</small></li>
                ))}
              </ul>
            </>
          ) : <p className="ranked-muted">Você ainda não concluiu nenhuma temporada.</p>}
        </div>
      ) : null}

      {tab === 'leaderboard' ? (
        <div className="ranked-board" data-testid="ranked-board">
          {store.leaderboard.length ? <Podium rows={store.leaderboard.slice(0, 3)} onOpen={onOpenPlayer} /> : null}
          {store.leaderboard.length > 3 ? (
            <ol className="lb-list" start={4}>
              {store.leaderboard.slice(3).map((row) => <LeaderRow key={row.rank_position} row={row} onOpen={onOpenPlayer} />)}
            </ol>
          ) : null}
          {!store.leaderboard.length ? <p className="ranked-muted">Nenhum duelista no placar ainda.</p> : null}
          {myRow ? (
            <>
              <p className="lb-gap" aria-hidden="true">···</p>
              <ol className="lb-list lb-list--me" start={myRow.rank_position}>
                <LeaderRow row={myRow} onOpen={onOpenPlayer} />
              </ol>
            </>
          ) : null}
        </div>
      ) : null}

      {tab === 'history' ? (
        <div className="ranked-history">
          <ul>
            {store.history.map((match) => {
              const won = match.winner_id === userId;
              const delta = won ? match.winner_xp_delta : match.loser_xp_delta;
              const after = won ? match.winner_after : match.loser_after;
              return (
                <li key={match.match_id} className={`rh-row ${won ? 'is-win' : 'is-loss'}`}>
                  <span className="rh-seal" aria-hidden="true"><b>{won ? 'V' : 'D'}</b></span>
                  <div className="rh-main">
                    <strong>{won ? 'Vitória' : 'Derrota'}{after.change === 'promotion' ? <em>Promoção</em> : after.change === 'demotion' ? <em>Rebaixado</em> : null}</strong>
                    <span>vs {won ? match.loser_name : match.winner_name}</span>
                  </div>
                  <div className="rh-side">
                    <span className="rh-xp">{delta >= 0 ? '+' : '−'}{Math.abs(delta)} XP</span>
                    <time dateTime={match.created_at}>{new Date(match.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time>
                  </div>
                </li>
              );
            })}
            {!store.history.length ? <li className="ranked-muted">Nenhuma partida ranqueada ainda.</li> : null}
          </ul>
          {!store.historyDone ? <button type="button" className="ranked-more" onClick={() => void store.loadMoreHistory()}>Carregar mais</button> : null}
        </div>
      ) : null}

    </section>
  );
}
