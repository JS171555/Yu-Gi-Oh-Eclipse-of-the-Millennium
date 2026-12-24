import { useEffect, useMemo, useRef, useState } from 'react';
import { db } from '../data';
import { ArrowLeft, CalendarDays, Check, Crown, Flame, Gem, Gift, Layers, Lock, Pencil, Percent, Plus, Skull, Swords, Trophy, WalletCards, X, Zap } from '../ui/icons';
import type { ComponentType, CSSProperties, ReactNode } from 'react';
import { shouldReduceMotion } from '../store/settingsStore';
import { useAuthStore } from '../store/authStore';
import { useCollectionStore } from '../store/collectionStore';
import { cleanProfileName, PROFILE_FAVORITES_MAX, PROFILE_NAME_MAX, PROFILE_NAME_MIN, useProfileStore } from '../store/profileStore';
import { getTierConfig, STARS_PER_TIER } from '../ranked/rankConfig';
import { isPromotionReady, xpFraction, xpToNext, type RankState } from '../ranked/rankProgression';
import { useRankedStore } from '../ranked/rankedStore';
import { readProgress } from '../ui/freeDuelProgress';
import { readPvpPlayerName } from '../ui/pvpStorage';
import { AVATAR_OPTIONS, isAvatarUnlocked, resolveAvatar, type AvatarId } from '../ui/profileAvatars';
import { collectionSummary, currentStreak, daysLeft, memberSince, seasonLabel, toMatchEntries, uniqueDeckCards, winRate } from '../ui/profileStats';
import { CardView } from './CardView';
import { RankStars } from './ranked/RankStars';

type TileIcon = ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: boolean }>;

/** Bloco de número com ícone próprio: cada indicador tem um emblema exclusivo. */
function Tile({ icon: Icon, label, tone = 'gold', children }: { icon: TileIcon; label: string; tone?: 'gold' | 'win' | 'loss' | 'violet' | 'azure'; children: ReactNode }) {
  return (
    <div className={`profile-tile is-${tone}`}>
      <dt><span className="profile-tile__icon"><Icon size={16} strokeWidth={1.7} aria-hidden /></span>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const PROFILE_HISTORY_LIMIT = 5;

const CAMPAIGN_ROWS = [
  { id: 'simon', label: 'Simon Muran', key: 'simonDefeatCount' },
  { id: 'royal-guard', label: 'Guarda Real', key: 'royalGuardDefeatCount' },
  { id: 'iona', label: 'Iona', key: 'ionaDefeatCount' },
  { id: 'dartz', label: 'Dartz', key: 'dartzDefeatCount' },
] as const;

/** Perfil do jogador: identidade (nome, foto, cartas favoritas), ranqueado, campanha, coleção e histórico. */
export function ProfileScreen({ onBack }: { onBack: () => void }) {
  const [leaving, setLeaving] = useState(false);
  const leaveTimer = useRef<number | null>(null);
  const user = useAuthStore((s) => s.user);
  const dataRevision = useAuthStore((s) => s.dataRevision);
  const name = useProfileStore((s) => s.name);
  const avatar = useProfileStore((s) => s.avatar);
  const favorites = useProfileStore((s) => s.favorites);
  const setName = useProfileStore((s) => s.setName);
  const setAvatar = useProfileStore((s) => s.setAvatar);
  const setFavorites = useProfileStore((s) => s.setFavorites);
  const owned = useCollectionStore((s) => s.owned);
  const deck = useCollectionStore((s) => s.deck);
  const drops = useCollectionStore((s) => s.drops);
  const ranked = useRankedStore();
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [cardsOpen, setCardsOpen] = useState(false);

  const userId = user?.id ?? null;
  const progress = useMemo(() => readProgress(undefined, userId ?? undefined), [userId, dataRevision]);
  const portrait = resolveAvatar(avatar, progress);
  const displayName = name ?? 'Duelista';

  useEffect(() => { if (userId) void ranked.refresh(userId, readPvpPlayerName()); }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (leaveTimer.current !== null) window.clearTimeout(leaveTimer.current); }, []);

  function handleBack() {
    if (leaving) return;
    setLeaving(true);
    leaveTimer.current = window.setTimeout(onBack, shouldReduceMotion() ? 0 : 220);
  }

  const { profile, season, position } = ranked;
  const state: RankState | null = profile ? { tier: profile.tier as RankState['tier'], stars: profile.stars, xp: profile.xp } : null;
  const tier = state ? getTierConfig(state.tier) : null;
  const entries = useMemo(() => (userId ? toMatchEntries(ranked.history, userId) : []), [ranked.history, userId]);
  const streak = currentStreak(entries);
  /** O histórico do perfil mostra só as 5 partidas mais recentes. */
  const recent = entries.slice(0, PROFILE_HISTORY_LIMIT);
  const collection = collectionSummary(owned, deck, drops);
  const since = memberSince(user?.created_at);
  const favoriteIds = favorites.filter((id) => (owned[id] ?? 0) > 0);
  const nameError = editingName && nameDraft !== '' && !cleanProfileName(nameDraft) ? `Use de ${PROFILE_NAME_MIN} a ${PROFILE_NAME_MAX} caracteres.` : null;

  function saveName() {
    if (setName(nameDraft)) setEditingName(false);
  }

  return (
    <main className={`profile-screen${leaving ? ' is-leaving' : ''}`} data-testid="profile-screen" aria-labelledby="profile-title">
      <div className="profile-screen__backdrop" aria-hidden="true" />
      <div className="profile-shell">
        <header className="screen-header profile-header">
          <button type="button" className="btn-ghost btn-menu-return screen-return" onClick={handleBack} disabled={leaving} aria-label="Voltar ao menu">
            <ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Voltar ao menu</span>
          </button>
          <h1 id="profile-title" className="screen-title profile-heading"><span>PERFIL</span></h1>
        </header>

        <section className="profile-hero" aria-label="Identidade">
          <button type="button" className="profile-avatar" onClick={() => setAvatarOpen(true)} aria-label="Trocar foto de perfil" data-testid="profile-avatar">
            <img src={portrait.src} alt="" width={112} height={112} decoding="async" draggable={false} />
            <span className="profile-avatar__edit" aria-hidden="true"><Pencil size={13} strokeWidth={2} /></span>
          </button>
          <div className="profile-hero__who">
            {editingName ? (
              <form className="profile-name-edit" onSubmit={(event) => { event.preventDefault(); saveName(); }}>
                <input
                  value={nameDraft}
                  maxLength={PROFILE_NAME_MAX}
                  autoFocus
                  aria-label="Nome do perfil"
                  aria-invalid={nameError ? true : undefined}
                  onChange={(event) => setNameDraft(event.target.value)}
                  data-testid="profile-name-edit-input"
                />
                <button type="submit" className="profile-icon-btn is-confirm" disabled={!cleanProfileName(nameDraft)} aria-label="Salvar nome"><Check size={16} strokeWidth={2.4} aria-hidden="true" /></button>
                <button type="button" className="profile-icon-btn" onClick={() => setEditingName(false)} aria-label="Cancelar"><X size={16} strokeWidth={2} aria-hidden="true" /></button>
              </form>
            ) : (
              <h2 className="profile-name" data-testid="profile-name">
                <span>{displayName}</span>
                <button type="button" className="profile-icon-btn" onClick={() => { setNameDraft(name ?? ''); setEditingName(true); }} aria-label="Alterar nome do perfil" data-testid="profile-name-edit"><Pencil size={14} strokeWidth={2} aria-hidden="true" /></button>
              </h2>
            )}
            {nameError ? <p className="profile-name-error" role="alert">{nameError}</p> : null}
            <ul className="profile-chips">
              {tier ? <li className="profile-chip is-tier" data-tier={tier.key}>{tier.name}</li> : null}
              {position?.rank ? (
                <li className={`profile-chip is-position${position.rank <= 3 ? ' is-medal' : ''}`} data-testid="profile-position">
                  {position.rank <= 3 ? <img src={`/assets/ranked/medal-${position.rank}.webp`} alt="" width={24} height={24} decoding="async" draggable={false} /> : null}
                  {position.rank <= 3 ? `${position.rank}º no ranking` : `#${position.rank} no ranking`}
                </li>
              ) : null}
              {!user ? <li className="profile-chip">Convidado</li> : null}
            </ul>
            {since ? <p className="profile-since">Desde {since}</p> : null}
          </div>
        </section>

        <div className="profile-grid">
          <section className="profile-card profile-card--wide profile-rank" aria-labelledby="profile-rank-title" data-testid="profile-rank">
            <h3 id="profile-rank-title" className="profile-card__label">PvP Ranqueado</h3>
            {!user ? (
              <p className="profile-muted">Entre na sua conta para jogar o ranqueado e acompanhar elo, XP e histórico aqui.</p>
            ) : ranked.error && !profile ? (
              <div className="profile-muted" role="alert">
                <p>Não foi possível carregar o ranqueado agora.</p>
                <button type="button" className="profile-link-btn" onClick={() => void ranked.refresh(user.id, readPvpPlayerName())}>Tentar novamente</button>
              </div>
            ) : !profile || !state || !tier ? (
              <p className="profile-muted" aria-busy="true">Carregando…</p>
            ) : (
              <>
                <div className="profile-rank__top">
                  <span className="profile-rank__emblem-wrap" data-tier={tier.key} style={{ '--emblem': `url(/assets/ranked/rank-${tier.key}.webp)` } as CSSProperties}>
                    <img className="profile-rank__emblem" src={`/assets/ranked/rank-${tier.key}.webp`} alt="" width={88} height={85} decoding="async" draggable={false} />
                  </span>
                  <div className="profile-rank__info">
                    <p className="profile-rank__season">{season ? `${seasonLabel(season.season_key)} · ${daysLeft(season.ends_at)} d restantes` : 'Temporada atual'}</p>
                    <strong className="profile-rank__tier" data-tier={tier.key}>{tier.name}</strong>
                    <RankStars stars={state.stars} size={20} />
                  </div>
                  <div className="profile-rank__xp-total" aria-label="XP total">
                    <strong>{profile.xp.toLocaleString('pt-BR')}</strong>
                    <span>XP</span>
                  </div>
                </div>
                <div className="profile-xpbar" role="progressbar" aria-valuemin={0} aria-valuemax={tier.xpPerStar} aria-valuenow={state.xp} aria-label="Progresso de XP">
                  <div className="profile-xpbar__fill" style={{ width: `${Math.round(xpFraction(state) * 100)}%` }} />
                </div>
                <p className="profile-rank__hint">
                  {isPromotionReady(state) ? (state.tier === 6 ? 'Elo máximo' : 'Barra cheia: a próxima vitória promove') : `${state.xp} / ${tier.xpPerStar} XP · +${xpToNext(state)} para a próxima estrela (${state.stars}/${STARS_PER_TIER})`}
                </p>
              </>
            )}
          </section>

          <section className="profile-card profile-card--wide" aria-labelledby="profile-fav-title" data-testid="profile-favorites">
            <div className="profile-card__head">
              <h3 id="profile-fav-title" className="profile-card__label">Cartas favoritas</h3>
              <button type="button" className="profile-link-btn" onClick={() => setCardsOpen(true)} data-testid="profile-favorites-edit">Editar</button>
            </div>
            <ul className="profile-favs">
              {Array.from({ length: PROFILE_FAVORITES_MAX }, (_, index) => {
                const id = favoriteIds[index];
                return (
                  <li key={index}>
                    <button type="button" className={`profile-fav${id ? ' is-filled' : ''}`} onClick={() => setCardsOpen(true)} aria-label={id ? `Trocar ${db.getCard(id).name}` : `Escolher carta favorita ${index + 1}`}>
                      {id ? <CardView cardId={id} showIcons={false} /> : <Plus size={20} strokeWidth={1.6} aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {favoriteIds.length === 0 ? <p className="profile-muted">Escolha até {PROFILE_FAVORITES_MAX} cartas do seu deck para mostrar no perfil.</p> : null}
          </section>

          {user && profile ? (
            <section className="profile-card profile-card--wide" aria-labelledby="profile-perf-title" data-testid="profile-performance">
              <h3 id="profile-perf-title" className="profile-card__label">Desempenho</h3>
              <dl className="profile-tiles">
                <Tile icon={Trophy} label="Vitórias" tone="win">{profile.wins}</Tile>
                <Tile icon={Skull} label="Derrotas" tone="loss">{profile.losses}</Tile>
                <Tile icon={Percent} label="Aproveitamento">{winRate(profile.wins, profile.total_matches)}%</Tile>
                <Tile icon={Swords} label="Partidas">{profile.total_matches}</Tile>
                <Tile icon={CalendarDays} label="Temporada" tone="azure">{profile.season_wins}V · {profile.season_losses}D</Tile>
                <Tile icon={Zap} label="XP da temporada" tone="violet">{profile.season_xp.toLocaleString('pt-BR')}</Tile>
                <Tile icon={Crown} label="Posição">{position?.rank ? `#${position.rank}` : '—'}{position?.rank && position.total ? <small>/{position.total}</small> : null}</Tile>
                <Tile icon={Flame} label="Sequência" tone={streak ? (streak.won ? 'win' : 'loss') : 'gold'}>{streak ? `${streak.length} ${streak.won ? 'V' : 'D'}` : '—'}</Tile>
              </dl>
            </section>
          ) : null}

          <section className="profile-card" aria-labelledby="profile-camp-title" data-testid="profile-campaign">
            <h3 id="profile-camp-title" className="profile-card__label">Duelistas derrotados</h3>
            <ul className="profile-camp">
              {CAMPAIGN_ROWS.map((row) => {
                const wins = progress[row.key] ?? 0;
                const option = AVATAR_OPTIONS.find((item) => item.id === row.id)!;
                return (
                  <li key={row.id} className={wins > 0 ? 'is-done' : ''}>
                    <img src={option.src} alt="" width={36} height={36} loading="lazy" decoding="async" draggable={false} />
                    <span>{row.label}</span>
                    <strong>{wins > 0 ? `${wins} ${wins === 1 ? 'vitória' : 'vitórias'}` : '—'}</strong>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="profile-card" aria-labelledby="profile-coll-title" data-testid="profile-collection">
            <h3 id="profile-coll-title" className="profile-card__label">Coleção</h3>
            <dl className="profile-tiles is-compact">
              <Tile icon={Gem} label="Cartas únicas" tone="violet">{collection.unique}<small>/{collection.total}</small></Tile>
              <Tile icon={Layers} label="Cópias">{collection.copies}</Tile>
              <Tile icon={WalletCards} label="No deck" tone="azure">{collection.deckCards}<small>/40</small></Tile>
              <Tile icon={Gift} label="Drops" tone="win">{collection.drops}</Tile>
            </dl>
            <div className="profile-xpbar is-thin" role="progressbar" aria-valuemin={0} aria-valuemax={collection.total} aria-valuenow={collection.unique} aria-label="Progresso da coleção">
              <div className="profile-xpbar__fill" style={{ width: `${Math.round((collection.unique / Math.max(1, collection.total)) * 100)}%` }} />
            </div>
          </section>

          {user ? (
            <section className="profile-card profile-card--wide" aria-labelledby="profile-hist-title" data-testid="profile-history">
              <div className="profile-card__head">
                <h3 id="profile-hist-title" className="profile-card__label">Histórico</h3>
                {streak && streak.length > 1 ? <span className={`profile-streak ${streak.won ? 'is-win' : 'is-loss'}`}>{streak.length} {streak.won ? 'vitórias' : 'derrotas'} seguidas</span> : null}
              </div>
              {entries.length === 0 ? <p className="profile-muted">{ranked.loading ? 'Carregando…' : 'Nenhuma partida ranqueada ainda.'}</p> : (
                <div className="ranked-history">
                  <ul>
                    {recent.map((entry) => (
                      <li key={entry.id} className={`rh-row ${entry.won ? 'is-win' : 'is-loss'}`}>
                        <span className="rh-seal" aria-hidden="true"><b>{entry.won ? 'V' : 'D'}</b></span>
                        <div className="rh-main">
                          <strong>{entry.won ? 'Vitória' : 'Derrota'}{entry.change === 'promotion' ? <em>Promoção</em> : entry.change === 'demotion' ? <em>Rebaixado</em> : null}</strong>
                          <span>vs {entry.opponent}</span>
                        </div>
                        <div className="rh-side">
                          <span className="rh-xp">{entry.xpDelta >= 0 ? '+' : '−'}{Math.abs(entry.xpDelta)} XP</span>
                          <time dateTime={entry.at}>{new Date(entry.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {ranked.pastSeasons.length ? (
                <>
                  <h4 className="profile-subtitle">Temporadas anteriores</h4>
                  <ul className="profile-seasons">
                    {ranked.pastSeasons.map((row) => (
                      <li key={row.season_key}>
                        <span>{seasonLabel(row.season_key)}</span>
                        <strong>{getTierConfig(row.tier).name} · {row.stars}★</strong>
                        <small>#{row.final_position} · {row.season_wins}V/{row.season_losses}D</small>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </section>
          ) : null}
        </div>
      </div>

      {avatarOpen ? (
        <AvatarPicker
          current={portrait.id}
          progress={progress}
          onPick={(id) => { setAvatar(id); setAvatarOpen(false); }}
          onClose={() => setAvatarOpen(false)}
        />
      ) : null}
      {cardsOpen ? (
        <CardPicker
          deck={deck}
          initial={favoriteIds}
          onSave={(ids) => { setFavorites(ids); setCardsOpen(false); }}
          onClose={() => setCardsOpen(false)}
        />
      ) : null}
    </main>
  );
}

function Sheet({ title, subtitle, onClose, children, footer }: { title: string; subtitle?: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="profile-sheet-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="profile-sheet" role="dialog" aria-modal="true" aria-label={title}>
        <header className="profile-sheet__head">
          <div><h3>{title}</h3>{subtitle ? <p>{subtitle}</p> : null}</div>
          <button type="button" className="profile-icon-btn" onClick={onClose} aria-label="Fechar"><X size={18} strokeWidth={2} aria-hidden="true" /></button>
        </header>
        <div className="profile-sheet__body">{children}</div>
        {footer ? <footer className="profile-sheet__foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

function AvatarPicker({ current, progress, onPick, onClose }: { current: AvatarId; progress: ReturnType<typeof readProgress>; onPick: (id: AvatarId) => void; onClose: () => void }) {
  return (
    <Sheet title="Foto de perfil" subtitle="Derrote um duelista para liberar o retrato dele." onClose={onClose}>
      <ul className="profile-avatars" data-testid="profile-avatar-picker">
        {AVATAR_OPTIONS.map((option) => {
          const unlocked = isAvatarUnlocked(option.id, progress);
          return (
            <li key={option.id}>
              <button
                type="button"
                className={`profile-avatar-option${current === option.id ? ' is-active' : ''}${unlocked ? '' : ' is-locked'}`}
                disabled={!unlocked}
                onClick={() => onPick(option.id)}
                aria-pressed={current === option.id}
                data-testid={`profile-avatar-${option.id}`}
              >
                <span className="profile-avatar-option__img"><img src={option.src} alt="" width={84} height={84} loading="lazy" decoding="async" draggable={false} />{unlocked ? null : <span className="profile-avatar-option__lock"><Lock size={18} strokeWidth={2} aria-hidden="true" /></span>}</span>
                <strong>{option.label}</strong>
                <small>{unlocked ? (current === option.id ? 'Em uso' : 'Disponível') : option.hint}</small>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}

function CardPicker({ deck, initial, onSave, onClose }: { deck: readonly number[]; initial: readonly number[]; onSave: (ids: number[]) => void; onClose: () => void }) {
  const choices = useMemo(() => uniqueDeckCards(deck), [deck]);
  const [selected, setSelected] = useState<number[]>(() => initial.filter((id) => choices.includes(id)));
  const toggle = (id: number) => setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : list.length >= PROFILE_FAVORITES_MAX ? list : [...list, id]));
  return (
    <Sheet
      title="Cartas favoritas"
      subtitle={`Escolha até ${PROFILE_FAVORITES_MAX} cartas do seu deck · ${selected.length}/${PROFILE_FAVORITES_MAX}`}
      onClose={onClose}
      footer={<><button type="button" className="profile-btn" onClick={() => setSelected([])} disabled={selected.length === 0}>Limpar</button><button type="button" className="profile-btn is-primary" onClick={() => onSave(selected)} data-testid="profile-favorites-save">Salvar</button></>}
    >
      {choices.length === 0 ? <p className="profile-muted">Seu deck está vazio. Monte um deck para escolher suas favoritas.</p> : (
        <ul className="profile-picker" data-testid="profile-card-picker">
          {choices.map((id) => {
            const order = selected.indexOf(id);
            return (
              <li key={id}>
                <button type="button" className={`profile-pick${order >= 0 ? ' is-selected' : ''}`} onClick={() => toggle(id)} aria-pressed={order >= 0} aria-label={db.getCard(id).name} disabled={order < 0 && selected.length >= PROFILE_FAVORITES_MAX}>
                  <CardView cardId={id} showIcons={false} />
                  {order >= 0 ? <span className="profile-pick__order">{order + 1}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Sheet>
  );
}
