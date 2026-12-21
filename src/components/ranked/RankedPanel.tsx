import { useEffect, useMemo, useState } from 'react';
import { useRememberedState } from '../../ui/useScreenMemory';
import { getTierConfig, STARS_PER_TIER } from '../../ranked/rankConfig';
import { isPromotionReady, xpFraction, xpToNext } from '../../ranked/rankProgression';
import { useRankedStore } from '../../ranked/rankedStore';
import type { RankState } from '../../ranked/rankProgression';
import { RankEmblem } from './RankEmblem';
import { RankStars } from './RankStars';

const MONTHS = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
function seasonLabel(key: string): string {
  const [year, month] = key.split('-').map(Number);
  const text = MONTHS.format(new Date(Date.UTC(year, month - 1, 1)));
  return text.charAt(0).toUpperCase() + text.slice(1);
}
function daysLeft(endsAt: string): number { return Math.max(0, Math.ceil((new Date(endsAt).getTime() - Date.now()) / 86_400_000)); }

type Tab = 'overview' | 'leaderboard' | 'history';

type Props = { userId: string; displayName: string };

export function RankedPanel({ userId, displayName }: Props) {
  const store = useRankedStore();
  const [tab, setTab] = useRememberedState<Tab>('online', 'rankedTab', 'overview');
  const { profile, season, position, refresh } = store;

  useEffect(() => { void refresh(userId, displayName); }, [userId, refresh]); // eslint-disable-line react-hooks/exhaustive-deps

  const state: RankState | null = profile ? { tier: profile.tier as RankState['tier'], stars: profile.stars, xp: profile.xp } : null;
  const tier = state ? getTierConfig(state.tier) : null;
  const ready = state ? isPromotionReady(state) : false;
  const isMax = state?.tier === 6;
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
        <div className="ranked-board">
          <table>
            <thead><tr><th>#</th><th>Duelista</th><th>Elo</th><th>XP temp.</th></tr></thead>
            <tbody>
              {store.leaderboard.map((row) => (
                <tr key={row.rank_position} className={row.is_me ? 'is-me' : undefined}>
                  <td>{row.rank_position}</td>
                  <td>{row.display_name}{row.is_me ? ' (você)' : ''}</td>
                  <td><img src={`/assets/ranked/rank-${getTierConfig(row.tier).key}.webp`} alt={getTierConfig(row.tier).name} width={28} height={27} loading="lazy" decoding="async" /> {row.stars}★</td>
                  <td>{row.season_xp}</td>
                </tr>
              ))}
              {!store.leaderboard.length ? <tr><td colSpan={4} className="ranked-muted">Nenhum duelista no placar ainda.</td></tr> : null}
            </tbody>
          </table>
          {!store.leaderboardDone ? <button type="button" className="ranked-more" onClick={() => void store.loadMoreLeaderboard()}>Carregar mais</button> : null}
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
