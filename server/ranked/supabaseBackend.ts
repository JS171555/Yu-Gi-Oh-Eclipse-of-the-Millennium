import { createClient } from '@supabase/supabase-js';
import type { RpcCaller } from './rankedService.ts';

export type VerifiedIdentity = { userId: string };
export type TokenVerifier = (accessToken: string) => Promise<VerifiedIdentity | null>;

/**
 * Backend do PvP ranqueado no Supabase. Usa SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY, que existem
 * SOMENTE no ambiente do servidor (Render) — nunca no bundle do frontend.
 */
export function createSupabaseBackend(env: Record<string, string | undefined> = process.env): { rpc: RpcCaller; verifyToken: TokenVerifier } | null {
  const url = env.SUPABASE_URL ?? env.VITE_SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  const client = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const rpc: RpcCaller = async (fn, args) => {
    const { data, error } = await client.rpc(fn, args ?? {});
    if (error) throw new Error(`rpc ${fn}: ${error.message}`);
    return data;
  };
  // A identidade vem do JWT verificado pelo Supabase Auth (assinatura, expiração, usuário existente).
  const verifyToken: TokenVerifier = async (accessToken) => {
    if (!accessToken || accessToken.length > 4096) return null;
    const { data, error } = await client.auth.getUser(accessToken);
    if (error || !data.user?.id) return null;
    return { userId: data.user.id };
  };
  return { rpc, verifyToken };
}
