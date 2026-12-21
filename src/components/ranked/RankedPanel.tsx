import { useEffect, useMemo, useState } from 'react';
import { getTierConfig, RANKED_CONFIG, STARS_PER_TIER } from '../../ranked/rankConfig';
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

type Props = {
  userId: string;
  displayName: string;
  deckLabel: string;
  statusLabel: { title: string; detail: string };
  busy: boolean;
  onJoin: () => void;
  onCancel: () => void;
  onOpenDeck: () => void;
  authError: string | null;
};

export function RankedPanel({ userId, displayName, deckLabel, statusLabel, busy, onJoin, onCancel, onOpenDeck, authError }: Props) {
  const store = useRankedStore();
  const [tab, setTab] = useState<Tab>('overview');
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
        <button type="button" className="online-secondary" onClick={() => void refresh(userId, displayName)}>Tentar novamente</button>
      </section>
    );
  }
  if (!profile || !state || !tier) return <section className="ranked-panel ranked-panel--loading" aria-busy="true"><p>Carregando seu perfil ranqueado…</p></section>;

  return (
    <section className="ranked-panel" aria-label="PvP Ranqueado" data-testid="ranked-panel">
      <div className="ranked-hero">
        <RankEmblem tier={state.tier} />
        <div className="ranked-hero__info">
          <p className="ranked-hero__eyebrow">{season ? `${seasonLabel(season.season_key)} · ${daysLeft(season.ends_at)} dias restantes` : 'Temporada'}</p>
          <h2 className="ranked-hero__tier" data-tier={tier.key}>{tier.name}</h2>
          <RankStars stars={state.stars} />
          <div className="ranked-xp" role="progressbar" aria-valuemin={0} aria-valuemax={tier.xpPerStar} aria-valuenow={state.xp} aria-label="Progresso de XP">
            <div className="ranked-xp__fill" style={{ width: `${Math.round(xpFraction(state) * 100)}%` }} />
          </div>
          <p className="ranked-xp__label">
            {ready ? (isMax ? 'Elo máximo alcançado — continue vencendo pelo topo do placar' : 'Barra cheia: a próxima vitória promove você!') : `${state.xp} / ${tier.xpPerStar} XP · faltam ${xpToNext(state)} XP para a próxima estrela`}
          </p>
          <p className="ranked-xp__hint">Vitória +{tier.winXp} XP · Derrota −{tier.lossXp} XP</p>
        </div>
      </div>

      <dl className="ranked-stats">
        <div><dt>Vitórias</dt><dd>{profile.wins}</dd></div>
        <div><dt>Derrotas</dt><dd>{profile.losses}</dd></div>
        <div><dt>Partidas</dt><dd>{profile.total_matches}</dd></div>
        <div><dt>Aproveitamento</dt><dd>{winRate}%</dd></div>
        <div><dt>XP da temporada</dt><dd>{profile.season_xp}</dd></div>
        <div><dt>Posição global</dt><dd>{position?.rank ? `#${position.rank}` : '—'}<small>{position?.total ? ` de ${position.total}` : ''}</small></dd></div>
      </dl>

      <div className="ranked-tabs" role="tablist" aria-label="Seções do ranqueado">
        {([['overview', 'Resumo'], ['leaderboard', 'Placar global'], ['history', 'Histórico']] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`ranked-tab${tab === id ? ' is-active' : ''}`} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>

      {tab === 'overview' ? (
        <div className="ranked-overview">
          <p>Cada elo tem {STARS_PER_TIER} estrelas. Encha a barra de XP para ganhar uma estrela; com {STARS_PER_TIER} estrelas, uma vitória extra promove ao próximo elo (começando com {RANKED_CONFIG.promotionStars} estrela). Derrotas removem XP e podem tirar estrelas ou rebaixar.</p>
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
          {!store.leaderboardDone ? <button type="button" className="online-secondary" onClick={() => void store.loadMoreLeaderboard()}>Carregar mais</button> : null}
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
                <li key={match.match_id} className={won ? 'is-win' : 'is-loss'}>
                  <strong>{won ? 'Vitória' : 'Derrota'}</strong>
                  <span>vs {won ? match.loser_name : match.winner_name}</span>
                  <span className="ranked-history__xp">{delta >= 0 ? '+' : ''}{delta} XP</span>
                  {after.change === 'promotion' ? <em>Promoção!</em> : after.change === 'demotion' ? <em>Rebaixado</em> : null}
                  <time dateTime={match.created_at}>{new Date(match.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time>
                </li>
              );
            })}
            {!store.history.length ? <li className="ranked-muted">Nenhuma partida ranqueada ainda.</li> : null}
          </ul>
          {!store.historyDone ? <button type="button" className="online-secondary" onClick={() => void store.loadMoreHistory()}>Carregar mais</button> : null}
        </div>
      ) : null}

      <div className="ranked-queue" role="status" aria-live="polite">
        <strong>{statusLabel.title}</strong><small>{statusLabel.detail}</small>
        {authError ? <small className="ranked-queue__error">{authError}</small> : null}
      </div>
      {season?.status === 'closing' ? <p className="ranked-muted" role="note">A temporada está sendo encerrada; o ranqueado volta em instantes.</p> : null}
      <div className="ranked-actions">
        <button type="button" className="online-secondary" onClick={onOpenDeck}>Editar deck ({deckLabel}) <span aria-hidden="true">↗</span></button>
        <button type="button" className={`online-primary${busy ? ' online-primary--cancel' : ''}`} onClick={busy ? onCancel : onJoin} disabled={!busy && season?.status === 'closing'}>
          <span>{busy ? 'Cancelar' : 'Buscar partida ranqueada'}</span>
        </button>
      </div>
    </section>
  );
}
