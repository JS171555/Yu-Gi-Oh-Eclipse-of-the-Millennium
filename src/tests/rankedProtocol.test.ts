import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ONLINE_PROTOCOL_VERSION, parseClientMessage } from '../online/protocol';

const base = { type: 'queue.join', protocol: ONLINE_PROTOCOL_VERSION, playerId: 'p1', displayName: 'Ana', deck: [1, 2, 3] };
describe('protocolo ranqueado', () => {
  it('queue.join sem mode continua idêntico (PvP normal)', () => {
    expect(parseClientMessage(JSON.stringify(base))).toEqual(base);
    expect(parseClientMessage(JSON.stringify({ ...base, accessToken: 'x' }))).toEqual(base); // token ignorado fora do ranqueado
  });
  it('ranqueado exige accessToken não vazio e limitado', () => {
    expect(parseClientMessage(JSON.stringify({ ...base, mode: 'ranked' }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ ...base, mode: 'ranked', accessToken: '' }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ ...base, mode: 'ranked', accessToken: 'x'.repeat(5000) }))).toBeNull();
    expect(parseClientMessage(JSON.stringify({ ...base, mode: 'ranked', accessToken: 'jwt' }))).toMatchObject({ mode: 'ranked', accessToken: 'jwt' });
  });
});

describe('migração de ranqueado', () => {
  const sql = readFileSync('supabase/migrations/20261220000000_ranked_pvp.sql', 'utf8').replace(/--.*$/gm, '');
  it('é aditiva: sem DROP TABLE/TRUNCATE/DELETE e sem tocar em player_saves', () => {
    expect(sql).not.toMatch(/drop\s+table|truncate|delete\s+from|alter\s+table\s+public\.player_saves|player_saves/i);
  });
  it('liga RLS em todas as tabelas e nunca expõe a service_role ao cliente', () => {
    for (const table of ['ranked_seasons', 'ranked_profiles', 'ranked_matches', 'ranked_rank_changes', 'ranked_season_results']) expect(sql).toMatch(new RegExp(`alter table public\\.${table}\\s+enable row level security`));
    expect(sql).not.toMatch(/grant (insert|update|delete)[^;]*to[^;]*(anon|authenticated)/i);
  });
});
