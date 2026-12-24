import { useEffect, useState } from 'react';
import { Check, Clock, Swords, X } from '../../ui/icons';
import { useGameStore } from '../../store/gameStore';
import { selectIncomingInvite, useFriendsStore } from '../../friends/friendsStore';
import { FriendAvatar } from './friendUi';

function useCountdown(expiresAt: string | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!expiresAt) return undefined;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [expiresAt]);
  return expiresAt ? Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000)) : 0;
}

/**
 * Aviso global de desafios: convite recebido (aceitar/recusar, expira sozinho) e convite enviado (aguardando/cancelar).
 * Fica fora das telas para o jogador ser avisado em tempo real onde estiver no menu.
 */
export function DuelInviteLayer() {
  const screenOpen = useFriendsStore((s) => s.screenOpen);
  const showNotices = !screenOpen;
  const incoming = useFriendsStore(selectIncomingInvite);
  const outgoing = useFriendsStore((s) => s.invites.find((i) => i.direction === 'outgoing' && i.status === 'pending') ?? null);
  const respond = useFriendsStore((s) => s.respondInvite);
  const cancel = useFriendsStore((s) => s.cancelInvite);
  const refresh = useFriendsStore((s) => s.refresh);
  const notice = useFriendsStore((s) => s.notice);
  const dismissNotice = useFriendsStore((s) => s.dismissNotice);
  const busy = useGameStore((s) => Boolean(s.game) || s.online);
  const [working, setWorking] = useState(false);
  const inSeconds = useCountdown(incoming?.expiresAt);
  const outSeconds = useCountdown(outgoing?.expiresAt);

  // Convite vencido: some da tela e a lista é atualizada (o banco também o expira).
  useEffect(() => { if (incoming && inSeconds === 0) void refresh(); }, [incoming, inSeconds, refresh]);
  useEffect(() => { if (outgoing && outSeconds === 0) void refresh(); }, [outgoing, outSeconds, refresh]);

  useEffect(() => {
    if (!notice || !showNotices) return undefined;
    const timer = window.setTimeout(dismissNotice, 3800);
    return () => window.clearTimeout(timer);
  }, [notice, showNotices, dismissNotice]);

  if (busy) return null;
  if (!incoming && !outgoing && !(showNotices && notice)) return null;
  const run = async (work: () => Promise<boolean>) => { setWorking(true); await work(); setWorking(false); };

  return (
    <div className="duel-invite-layer" aria-live="polite">
      {incoming && inSeconds > 0 ? (
        <section className="duel-invite" data-testid="duel-invite-incoming" role="alertdialog" aria-label={`${incoming.name} desafiou você para um duelo`}>
          <FriendAvatar avatar={incoming.avatar} size={46} />
          <div className="duel-invite__text">
            <strong>{incoming.name}</strong>
            <span><Swords size={13} strokeWidth={1.8} aria-hidden="true" /> desafiou você para um duelo</span>
          </div>
          <div className="duel-invite__actions">
            <button type="button" className="friends-btn is-primary" disabled={working} onClick={() => void run(() => respond(incoming.id, true))} data-testid="duel-invite-accept"><Check size={15} strokeWidth={2.2} aria-hidden="true" />Aceitar</button>
            <button type="button" className="friends-btn" disabled={working} onClick={() => void run(() => respond(incoming.id, false))} data-testid="duel-invite-decline" aria-label="Recusar desafio"><X size={15} strokeWidth={2} aria-hidden="true" /></button>
          </div>
          <i className="duel-invite__timer" style={{ animationDuration: `${Math.max(1, inSeconds)}s` }} aria-hidden="true" />
        </section>
      ) : null}
      {outgoing && outSeconds > 0 && !incoming ? (
        <section className="duel-invite is-outgoing" data-testid="duel-invite-outgoing" role="status">
          <FriendAvatar avatar={outgoing.avatar} size={46} />
          <div className="duel-invite__text">
            <strong>{outgoing.name}</strong>
            <span><Clock size={13} strokeWidth={1.8} aria-hidden="true" /> aguardando resposta… {outSeconds}s</span>
          </div>
          <div className="duel-invite__actions">
            <button type="button" className="friends-btn" disabled={working} onClick={() => void run(() => cancel(outgoing.id))} data-testid="duel-invite-cancel">Cancelar</button>
          </div>
          <i className="duel-invite__timer" style={{ animationDuration: `${Math.max(1, outSeconds)}s` }} aria-hidden="true" />
        </section>
      ) : null}
      {showNotices && notice ? <div className={`friends-toast is-${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'} key={notice.id}><span>{notice.text}</span></div> : null}
    </div>
  );
}
