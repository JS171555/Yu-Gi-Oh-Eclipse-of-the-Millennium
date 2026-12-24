import { useEffect, useRef, useState } from 'react';
import { LegalConsent, LegalLinks } from './LegalConsent';
import { RotateCcw, ArrowLeft, Check, LogOut } from '../ui/icons';
import { shouldReduceMotion, useSettingsStore, type EffectsMode } from '../store/settingsStore';
import { isSupabaseConfigured, useAuthStore } from '../store/authStore';

const EFFECT_OPTIONS: { value: EffectsMode; title: string; detail: string }[] = [
  { value: 'full', title: 'Completo', detail: 'Animações, efeitos e partículas.' },
  { value: 'reduced', title: 'Reduzido', detail: 'Animações e efeitos, sem partículas.' },
  { value: 'off', title: 'Desativado', detail: 'Somente animações.' },
];

export function SettingsScreen({ onBack, onLogout }: { onBack: () => void; onLogout?: () => Promise<void> | void }) {
  const [leaving, setLeaving] = useState(false);
  const [exiting, setExiting] = useState(false);
  const exitTimer = useRef<number | null>(null);
  const effectsMode = useSettingsStore((state) => state.effectsMode);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const setEffectsMode = useSettingsStore((state) => state.setEffectsMode);
  const setReducedMotion = useSettingsStore((state) => state.setReducedMotion);
  const resetSettings = useSettingsStore((state) => state.resetSettings);
  const user = useAuthStore((state) => state.user);
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
  const legalAccepted = useAuthStore((state) => state.legalAccepted);

  useEffect(() => () => {
    if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
  }, []);

  function handleBack() {
    if (exiting) return;
    setExiting(true);
    exitTimer.current = window.setTimeout(onBack, shouldReduceMotion() ? 0 : 260);
  }

  return (
    <main className={`settings-screen profile-screen${exiting ? ' is-leaving' : ''}`} data-testid="settings-screen" aria-labelledby="settings-title">
      <div className="profile-screen__backdrop" aria-hidden="true" />
      <div className="profile-shell st-shell">
        <header className="screen-header profile-header">
          <button type="button" className="settings-back btn-ghost btn-menu-return screen-return" onClick={handleBack} disabled={exiting} aria-label="Voltar ao menu">
            <ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Voltar ao menu</span>
          </button>
          <h1 id="settings-title" className="screen-title profile-heading">CONFIGURAÇÕES</h1>
        </header>

        <div className="st-tablet">
          {!user ? (
            <section className="st-section" aria-labelledby="google-save-title" data-testid="guest-google-save">
              <div className="st-head">
                <h2 id="google-save-title" className="st-label">Salvar seu progresso</h2>
                <p>Convidado: vincule o Google para sincronizar suas cartas, deck e vitórias sem perder o save local.</p>
              </div>
              <button type="button" className="st-google" onClick={() => void signInWithGoogle()} disabled={!isSupabaseConfigured || !legalAccepted}>
                <img src="/icons/google.webp" alt="" aria-hidden="true" />
                <span><strong>Salvar dados com Google</strong><small>{isSupabaseConfigured ? 'Vincular e sincronizar agora' : 'Supabase indisponível neste ambiente'}</small></span>
              </button>
              <LegalConsent />
            </section>
          ) : null}

          <section className="st-section" aria-labelledby="performance-title">
            <div className="st-head">
              <h2 id="performance-title" className="st-label">Efeitos visuais</h2>
              <p>Aplicado ao jogo inteiro, incluindo o Online PvP.</p>
            </div>
            <div className="st-options" role="radiogroup" aria-label="Nível de efeitos visuais">
              {EFFECT_OPTIONS.map((option) => {
                const active = effectsMode === option.value;
                return (
                  <button type="button" key={option.value} className={`st-option${active ? ' is-active' : ''}`} role="radio" aria-checked={active} onClick={() => setEffectsMode(option.value)}>
                    <span className="st-option__mark">{active ? <Check size={13} strokeWidth={2.6} aria-hidden="true" /> : null}</span>
                    <span className="st-option__text"><strong>{option.title}</strong><small>{option.detail}</small></span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="st-section" aria-labelledby="accessibility-title">
            <button type="button" className={`st-switch${reducedMotion ? ' is-active' : ''}`} role="switch" aria-checked={reducedMotion} aria-labelledby="accessibility-title" onClick={() => setReducedMotion(!reducedMotion)}>
              <span className="st-switch__text">
                <span id="accessibility-title" className="st-label">Movimento reduzido</span>
                <small>{reducedMotion ? 'Ativado' : 'Desativado'} · Reduz deslocamentos e transições.</small>
              </span>
              <span className="st-switch__track" aria-hidden="true"><span /></span>
            </button>
          </section>

          {onLogout ? (
            <section className="st-section st-session" aria-labelledby="session-title">
              <div className="st-head">
                <h2 id="session-title" className="st-label">Sessão</h2>
                <p>{user ? `Conectado como ${user.email}.` : 'Você está jogando como convidado. Seu progresso continua neste dispositivo.'}</p>
              </div>
              <button type="button" className="friends-btn is-danger" data-testid="settings-logout" aria-busy={leaving} disabled={leaving} onClick={() => { setLeaving(true); void onLogout(); }}>
                <LogOut size={15} aria-hidden="true" /> {leaving ? 'Encerrando…' : 'Encerrar sessão'}
              </button>
            </section>
          ) : null}
        </div>

        <footer className="st-footer">
          <span>Salvo automaticamente neste dispositivo.</span>
          <LegalLinks />
          <button type="button" className="friends-btn" onClick={resetSettings}>
            <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" /> Restaurar padrão
          </button>
        </footer>
      </div>
    </main>
  );
}
