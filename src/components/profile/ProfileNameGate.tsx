import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { cleanProfileName, PROFILE_NAME_MAX, PROFILE_NAME_MIN, useProfileStore } from '../../store/profileStore';
import { readPvpPlayerName, savePvpPlayerName } from '../../ui/pvpStorage';

/**
 * Primeiro acesso da conta: pede o nome do duelista. O nome escolhido vira o nome do perfil E o nome inicial do PvP online;
 * depois disso os dois são independentes (mudar o nome no PvP não altera o do perfil).
 * Só aparece com a conta já carregada (`synced`), para nunca pedir de novo por causa de um carregamento em andamento.
 */
export function ProfileNameGate() {
  const user = useAuthStore((s) => s.user);
  const syncState = useAuthStore((s) => s.syncState);
  const profileName = useProfileStore((s) => s.name);
  if (!user || syncState !== 'synced' || profileName !== null) return null;
  return <NamePrompt />;
}

function NamePrompt() {
  const setName = useProfileStore((s) => s.setName);
  const syncNow = useAuthStore((s) => s.syncNow);
  // Contas antigas já têm um nome de PvP: sugere esse.
  const suggestion = (() => { const saved = readPvpPlayerName(); return saved === 'Duelista' ? '' : saved; })();
  const [value, setValue] = useState(suggestion);
  const [touched, setTouched] = useState(false);
  const clean = cleanProfileName(value);
  const error = touched && !clean ? `Use de ${PROFILE_NAME_MIN} a ${PROFILE_NAME_MAX} caracteres.` : null;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (!clean) return;
    setName(clean);
    savePvpPlayerName(clean);
    void syncNow();
  }

  return (
    <div className="profile-gate" role="presentation">
      <form className="profile-gate__card" role="dialog" aria-modal="true" aria-labelledby="profile-gate-title" onSubmit={submit} data-testid="profile-name-gate">
        <p className="profile-gate__eyebrow">Bem-vindo, duelista</p>
        <h2 id="profile-gate-title">Qual é o seu nome?</h2>
        <p className="profile-gate__lead">Ele aparece no seu perfil e no PvP online. Depois, você pode mudar o nome do PvP sem alterar o do perfil.</p>
        <label className="profile-gate__field">
          <span>Nome de duelista</span>
          <input
            value={value}
            maxLength={PROFILE_NAME_MAX}
            autoFocus
            autoComplete="nickname"
            placeholder="Ex.: Yugi"
            onChange={(event) => setValue(event.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'profile-gate-error' : undefined}
            data-testid="profile-name-input"
          />
        </label>
        <p id="profile-gate-error" className="profile-gate__error" role="alert">{error ?? '\u00a0'}</p>
        <button type="submit" className="profile-gate__submit" disabled={!clean} data-testid="profile-name-submit">Confirmar nome</button>
      </form>
    </div>
  );
}
