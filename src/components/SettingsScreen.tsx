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
    <main className={`settings-screen${exiting ? ' is-leaving' : ''}`} data-testid="settings-screen" aria-labelledby="settings-title">
      <div className="settings-screen__backdrop" aria-hidden="true" />
      <div className="settings-shell">
        <header className="screen-header settings-header">
          <button type="button" className="settings-back btn-ghost btn-menu-return screen-return" onClick={handleBack} disabled={exiting} aria-label="Voltar ao menu">
            <ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Voltar ao menu</span>
          </button>
          <h1 id="settings-title" className="screen-title settings-heading">
            <span>CONFIGURAÇÕES</span>
          </h1>
        </header>
        <div className="settings-card-stack">
          {!user ? (
          <section className="settings-card settings-card--full settings-google-card" aria-labelledby="google-save-title" data-testid="guest-google-save">
            <div className="settings-card__title">
              <h2 id="google-save-title">Salvar seu progresso</h2>
              <p>Convidado: vincule o Google para sincronizar suas cartas, deck e vitórias sem perder o save local.</p>
            </div>
            <button type="button" className="settings-google-button" onClick={() => void signInWithGoogle()} disabled={!isSupabaseConfigured || !legalAccepted}>
              <img className="settings-google-button__icon" src="/icons/google.webp" alt="" aria-hidden="true" />
              <span><strong>Salvar dados com Google</strong><small>{isSupabaseConfigured ? 'Vincular e sincronizar agora' : 'Supabase indisponível neste ambiente'}</small></span>
            </button>
            <LegalConsent />
          </section>
          ) : null}

        <section className="settings-card settings-card--full" aria-labelledby="performance-title">
          <div className="settings-card__title">
            <h2 id="performance-title">Efeitos visuais</h2>
            <p>Aplicado ao jogo inteiro, incluindo o Online PvP.</p>
          </div>
          <div className="settings-choice-grid" role="radiogroup" aria-label="Nível de efeitos visuais">
            {EFFECT_OPTIONS.map((option) => {
              const active = effectsMode === option.value;
              return (
                <button
                  type="button"
                  key={option.value}
                  className={`settings-choice${active ? ' is-active' : ''}`}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setEffectsMode(option.value)}
                >
                  <span className="settings-choice__mark">{active ? <Check size={15} strokeWidth={2.4} aria-hidden="true" /> : null}</span>
                  <span><strong>{option.title}</strong><small>{option.detail}</small></span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="settings-card" aria-labelledby="accessibility-title">
          <div className="settings-card__title">
            <h2 id="accessibility-title">Movimento reduzido</h2>
          </div>
          <button
            type="button"
            className={`settings-toggle${reducedMotion ? ' is-active' : ''}`}
            role="switch"
            aria-checked={reducedMotion}
            onClick={() => setReducedMotion(!reducedMotion)}
          >
            <span className="settings-toggle__track"><span /></span>
            <span><strong>{reducedMotion ? 'Ativado' : 'Desativado'}</strong><small>Reduz deslocamentos e transições.</small></span>
          </button>
        </section>

        {onLogout ? (
          <section className="settings-card settings-session-card" aria-labelledby="session-title">
            <div className="settings-card__title">
              <h2 id="session-title">Sessão</h2>
              <p>{user ? `Conectado como ${user.email}.` : 'Você está jogando como convidado. Seu progresso continua neste dispositivo.'}</p>
            </div>
            <button type="button" className="btn-ghost account-action is-danger settings-logout" data-testid="settings-logout" aria-busy={leaving} disabled={leaving} onClick={() => { setLeaving(true); void onLogout(); }}>
              <LogOut size={15} aria-hidden="true" /> {leaving ? 'Encerrando…' : 'Encerrar sessão'}
            </button>
          </section>
        ) : null}
        </div>

        <footer className="settings-footer">
          <span>Salvo automaticamente neste dispositivo.</span>
          <LegalLinks />
          <button type="button" className="settings-reset" onClick={resetSettings}>
            <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" /> Restaurar padrão
          </button>
        </footer>
      </div>
    </main>
  );
}
