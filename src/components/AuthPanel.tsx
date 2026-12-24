import { FormEvent, useEffect, useState } from 'react';
import { ArrowLeft, Check, LogOut, Mail, RefreshCw, Shield, UserRound, X } from '../ui/icons';
import { isSupabaseConfigured, useAuthStore, type AuthView } from '../store/authStore';
import { LegalConsent } from './LegalConsent';

const titles: Record<AuthView, string> = {
  login: 'Entrar na conta',
  signup: 'Criar conta',
  recovery: 'Recuperar senha',
  'update-password': 'Nova senha',
};

export function AuthPanel({ onGuest }: { onGuest?: () => void }) {
  const user = useAuthStore((state) => state.user);
  const authView = useAuthStore((state) => state.authView);
  const loading = useAuthStore((state) => state.loading);
  const error = useAuthStore((state) => state.error);
  const message = useAuthStore((state) => state.message);
  const syncState = useAuthStore((state) => state.syncState);
  const setAuthView = useAuthStore((state) => state.setAuthView);
  const signIn = useAuthStore((state) => state.signIn);
  const signUp = useAuthStore((state) => state.signUp);
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
  const sendPasswordReset = useAuthStore((state) => state.sendPasswordReset);
  const updatePassword = useAuthStore((state) => state.updatePassword);
  const signOut = useAuthStore((state) => state.signOut);
  const syncNow = useAuthStore((state) => state.syncNow);
  const clearFeedback = useAuthStore((state) => state.clearFeedback);
  const legalAccepted = useAuthStore((state) => state.legalAccepted);
  const needsConsent = authView === 'login' || authView === 'signup';
  const consentBlocked = needsConsent && !legalAccepted;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');

  const [emailOpen, setEmailOpen] = useState(false);
  const gate = Boolean(onGuest);
  const showEmail = !gate || emailOpen || authView !== 'login';
  const view = showEmail ? authView : 'choices';

  useEffect(() => { clearFeedback(); }, [authView, clearFeedback]);

  function goBack() {
    clearFeedback();
    setEmailOpen(authView !== 'login');
    setAuthView('login');
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authView === 'update-password') {
      if (password.length < 6 || password !== confirmation) return;
      await updatePassword(password);
      return;
    }
    if (authView === 'recovery') {
      await sendPasswordReset(email);
      return;
    }
    if (authView === 'signup') {
      if (password.length < 6 || password !== confirmation) return;
      await signUp(email, password);
      return;
    }
    await signIn(email, password);
  }

  if (user && gate) {
    return <p className="auth-panel__entering" role="status">Entrando…</p>;
  }

  if (user) {
    return (
      <section className="account-card" data-testid="account-card" aria-labelledby="account-title">
        <div className="account-card__header"><Shield size={20} aria-hidden="true" /><div><h2 id="account-title">Conta sincronizada</h2><p>{user.email}</p></div><span className="account-card__status"><Check size={13} /> {syncState === 'syncing' ? 'Sincronizando' : 'Ativa'}</span></div>
        <p className="account-card__copy">Seu deck, cartas, vitórias e preferências são protegidos e separados dos demais duelistas.</p>
        <div className="account-card__actions">
          <button type="button" className="btn-ghost account-action" onClick={() => void syncNow()} disabled={syncState === 'syncing'}><RefreshCw size={15} /> {syncState === 'syncing' ? 'Sincronizando…' : 'Sincronizar agora'}</button>
          <button type="button" className="btn-ghost account-action is-danger" onClick={() => void signOut()}><LogOut size={15} /> Sair</button>
        </div>
      </section>
    );
  }

  return (
    <section className={`account-card${onGuest ? ' auth-panel--gate' : ''}`} data-testid="auth-panel" aria-labelledby="account-title">
      {!onGuest ? <div className="account-card__header"><Shield size={20} aria-hidden="true" /><div><h2 id="account-title">Conta e sincronização</h2><p>Jogue como convidado ou salve seu progresso na nuvem.</p></div></div> : null}
      {!isSupabaseConfigured ? <p className="account-card__notice">A autenticação será ativada quando as variáveis públicas do Supabase forem configuradas.</p> : null}
      <div className="auth-panel__view" key={view}>
      <div className={`auth-panel__title-row${!gate && authView === 'login' || view === 'choices' ? ' is-login' : ''}`}>
        {showEmail && (gate || authView !== 'login') ? <button type="button" className="auth-back" onClick={gate ? goBack : () => setAuthView('login')} aria-label="Voltar"><ArrowLeft size={15} /></button> : null}
        <h3 id={gate ? 'account-title' : undefined}>{view === 'choices' ? 'Como deseja entrar?' : titles[authView]}</h3>
      </div>
      {!gate && (authView === 'login' || authView === 'signup') ? <button type="button" className="google-button" onClick={() => void signInWithGoogle()} disabled={loading || !isSupabaseConfigured || consentBlocked}><img src="/icons/google.webp" alt="" aria-hidden="true" />Entrar com o Google</button> : null}
      {!gate && needsConsent ? <LegalConsent /> : null}
      {view === 'choices' ? <>
        <div className="auth-choice-list">
          <button type="button" className="google-button email-button" onClick={() => setEmailOpen(true)} disabled={!legalAccepted}><Mail className="auth-choice-icon" size={17} strokeWidth={1.8} aria-hidden="true" />Entrar com e-mail</button>
          <button type="button" className="guest-button" onClick={onGuest}><UserRound className="auth-choice-icon" size={17} strokeWidth={1.8} aria-hidden="true" />Jogar como convidado</button>
          <div className="auth-divider auth-choice-divider" aria-hidden="true"><span>ou</span></div>
          <button type="button" className="google-button" onClick={() => void signInWithGoogle()} disabled={loading || !isSupabaseConfigured || !legalAccepted}><img src="/icons/google.webp" alt="" aria-hidden="true" />Entrar com o Google</button>
          <LegalConsent />
        </div>
      </> : null}
      {!gate && (authView === 'login' || authView === 'signup') ? <div className="auth-divider"><span>ou use seu e-mail</span></div> : null}
      {showEmail ? <>
      <form className="auth-form" onSubmit={(event) => void submit(event)}>
        {authView !== 'update-password' ? <label>E-mail<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="duelista@exemplo.com" autoComplete="email" required /></label> : null}
        {authView !== 'recovery' ? <label>{authView === 'update-password' ? 'Nova senha' : 'Senha'}<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 6 caracteres" minLength={6} autoComplete={authView === 'login' ? 'current-password' : 'new-password'} required /></label> : null}
        {authView === 'signup' || authView === 'update-password' ? <label>Confirmar senha<input type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="Repita a senha" minLength={6} required /></label> : null}
        {(authView === 'signup' || authView === 'update-password') && password && confirmation && password !== confirmation ? <small className="auth-validation">As senhas precisam ser iguais.</small> : null}
        <button type="submit" className="btn-gold auth-submit" disabled={loading || !isSupabaseConfigured || consentBlocked}>{loading ? 'Aguarde…' : authView === 'recovery' ? 'Enviar link de recuperação' : authView === 'update-password' ? 'Atualizar senha' : authView === 'signup' ? 'Criar conta' : 'Entrar'}</button>
      </form>
      </> : null}
      {error ? <p className="auth-feedback is-error" role="alert"><X size={15} />{error}</p> : null}
      {message ? <p className="auth-feedback is-success" role="status"><Check size={15} />{message}</p> : null}
      {showEmail ? <div className="auth-links">
        {authView === 'login' ? <><button type="button" onClick={() => setAuthView('signup')}>Criar nova conta</button><button type="button" onClick={() => setAuthView('recovery')}>Esqueci minha senha</button></> : null}
        {authView === 'signup' ? <button type="button" onClick={() => setAuthView('login')}>Já tenho uma conta</button> : null}
        {authView === 'recovery' ? <button type="button" onClick={() => setAuthView('login')}>Voltar para entrar</button> : null}
      </div> : null}
      </div>
    </section>
  );
}
