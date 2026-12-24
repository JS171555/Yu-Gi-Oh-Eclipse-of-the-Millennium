import { supabase } from '../lib/supabase';

export interface ChristmasGiftState { eligible: boolean; claimed: boolean; cardId: number }
export type ChristmasGiftClaimStatus = 'ok' | 'already_claimed';

function client() {
  if (!supabase) throw new Error('Supabase não configurado');
  return supabase;
}

/** Elegibilidade (conta Google) e situação do resgate, decididas pelo servidor. */
export async function fetchChristmasGiftState(): Promise<ChristmasGiftState> {
  const { data, error } = await client().rpc('christmas_gift_state');
  if (error) throw new Error(error.message);
  const raw = data as { eligible?: unknown; claimed?: unknown; card_id?: unknown } | null;
  return { eligible: raw?.eligible === true, claimed: raw?.claimed === true, cardId: Number(raw?.card_id) };
}

/** Resgate idempotente: o servidor concede no máximo uma cópia por conta. */
export async function claimChristmasGift(): Promise<ChristmasGiftClaimStatus> {
  const { data, error } = await client().rpc('christmas_gift_claim');
  if (error) throw new Error(error.message);
  const status = (data as { status?: unknown } | null)?.status;
  if (status === 'ok' || status === 'already_claimed') return status;
  throw new Error('Resposta inesperada do servidor');
}
