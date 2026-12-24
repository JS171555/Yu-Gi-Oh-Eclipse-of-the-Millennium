-- Placar com identidade pública (retrato + ID público) para abrir o perfil do jogador a partir do ranking.
-- Aditiva: não altera ranked_leaderboard (a v1 continua existindo e o cliente cai nela se esta função não existir).
-- Só expõe o que já é público no sistema de amigos (public_id e avatar); nunca user_id nem e-mail.

create or replace function public.ranked_leaderboard_v2(p_limit integer default 25, p_offset integer default 0)
returns table (rank_position bigint, display_name text, tier smallint, stars smallint, xp integer, season_xp integer, season_wins integer, season_losses integer, is_me boolean, public_id text, avatar text)
language sql stable security definer set search_path = public, pg_temp as $$
  select row_number() over (order by (-p.tier), (-p.stars), (-p.xp), (-p.season_xp), (-p.season_wins), p.user_id) + greatest(p_offset, 0) as rank_position,
         p.display_name, p.tier, p.stars, p.xp, p.season_xp, p.season_wins, p.season_losses, p.user_id = auth.uid(),
         pp.public_id, pp.avatar
    from (
      select * from public.ranked_profiles
       where season_key = (select season_key from public.ranked_seasons where status in ('active','closing') order by starts_at desc limit 1)
       order by (-tier), (-stars), (-xp), (-season_xp), (-season_wins), user_id
       limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
    ) p
    left join public.player_public_profiles pp on pp.user_id = p.user_id
   where auth.uid() is not null
   order by rank_position;
$$;

revoke all on function public.ranked_leaderboard_v2(integer, integer) from public, anon;
grant execute on function public.ranked_leaderboard_v2(integer, integer) to authenticated;
