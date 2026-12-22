import { recordDrop } from './shopApi';
import { setDropListener } from '../store/collectionStore';
import { isSupabaseConfigured } from '../lib/supabase';

/**
 * Fila persistente de drops a registrar no servidor. O livro-razão do servidor
 * decide quais cópias são vendáveis e quais o `player_saves` aceita; por isso
 * cada drop é enviado ANTES da coleção ser sincronizada. Falhas de rede ou de
 * ritmo mantêm o item na fila e uma nova tentativa é agendada.
 */

interface PendingDrop { requestId: string; cardId: number }

const KEY = (userId: string) => `yugioh-eclipse:pending-drops:v1:${userId}`;
const RETRY_MS = 11_000;
let currentUserId: string | null = null;
let retryHandler: (() => void) | null = null;
let retryTimer: number | null = null;
let flushing: Promise<void> | null = null;

function read(userId: string): PendingDrop[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY(userId)) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item): item is PendingDrop => !!item && typeof item.requestId === 'string' && Number.isInteger(item.cardId))
      : [];
  } catch { return []; }
}
function write(userId: string, queue: PendingDrop[]): void {
  try {
    if (queue.length === 0) window.localStorage.removeItem(KEY(userId));
    else window.localStorage.setItem(KEY(userId), JSON.stringify(queue));
  } catch { /* armazenamento indisponível: o drop continua apenas em memória nesta sessão */ }
}
function uuid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.floor(Math.random() * 16); return (c === 'x' ? r : (r & 3) | 8).toString(16); });
}

export function pendingDropCount(userId: string): number { return read(userId).length; }

/** Chamado pelo authStore ao entrar/sair de uma conta. Convidados não registram drops. */
export function setDropSyncUser(userId: string | null, onRetry?: () => void): void {
  currentUserId = userId;
  if (onRetry) retryHandler = onRetry;
  if (retryTimer !== null && !userId) { window.clearTimeout(retryTimer); retryTimer = null; }
}

function scheduleRetry(): void {
  if (retryTimer !== null || !retryHandler) return;
  retryTimer = window.setTimeout(() => { retryTimer = null; retryHandler?.(); }, RETRY_MS);
}

export function enqueueDrop(cardId: number): void {
  if (!currentUserId || !isSupabaseConfigured) return;
  write(currentUserId, [...read(currentUserId), { requestId: uuid(), cardId }]);
  emit('queued');
}

type DropSyncListener = (event: 'queued' | 'flushed') => void;
const listeners = new Set<DropSyncListener>();
/** Avisa quando um drop entra na fila ou chega ao servidor (a loja usa para atualizar na hora). */
export function onDropSync(listener: DropSyncListener): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function emit(event: 'queued' | 'flushed'): void {
  listeners.forEach((listener) => { try { listener(event); } catch { /* ouvinte nunca quebra a fila */ } });
}

function removeFromQueue(userId: string, requestId: string): PendingDrop[] {
  // Relê o armazenamento: drops enfileirados durante o envio não podem ser sobrescritos.
  const next = read(userId).filter((item) => item.requestId !== requestId);
  write(userId, next);
  return next;
}

/** Envia a fila em ordem. Retorna quando esvaziou ou quando precisa esperar. */
export function flushPendingDrops(userId: string): Promise<void> {
  if (flushing) return flushing;
  flushing = (async () => {
    let sent = false;
    let queue = read(userId);
    while (queue.length > 0 && currentUserId === userId) {
      const head = queue[0];
      try {
        await recordDrop(head.requestId, head.cardId);
        sent = true;
      } catch (error) {
        const message = error instanceof Error ? error.message : '';
        // Rejeições definitivas (carta fora da tabela oficial etc.) não devem travar a fila.
        if (/invalid_drop|collection_limit|request_id_reuse/.test(message)) { queue = removeFromQueue(userId, head.requestId); continue; }
        if (sent) emit('flushed');
        scheduleRetry();   // rate_limited, rede ou migração ainda não aplicada
        return;
      }
      queue = removeFromQueue(userId, head.requestId);
    }
    if (sent) emit('flushed');
  })().finally(() => { flushing = null; });
  return flushing;
}

setDropListener((cardId) => enqueueDrop(cardId));
