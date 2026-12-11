import { Cog, RotateCcw, ArrowLeft, Check } from '../ui/icons';
import { useSettingsStore, type EffectsMode } from '../store/settingsStore';

const EFFECT_OPTIONS: { value: EffectsMode; title: string; detail: string }[] = [
  { value: 'full', title: 'Completo', detail: 'Todas as animações e efeitos visuais do jogo.' },
  { value: 'reduced', title: 'Reduzido', detail: 'Mantém a apresentação, com efeitos mais leves.' },
  { value: 'off', title: 'Desativado', detail: 'Desliga efeitos decorativos para máxima fluidez.' },
];

export function SettingsScreen({ onBack }: { onBack: () => void }) {
  const effectsMode = useSettingsStore((state) => state.effectsMode);
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);
  const setEffectsMode = useSettingsStore((state) => state.setEffectsMode);
  const setReducedMotion = useSettingsStore((state) => state.setReducedMotion);
  const resetSettings = useSettingsStore((state) => state.resetSettings);

  return (
    <main className="settings-screen" data-testid="settings-screen" aria-labelledby="settings-title">
      <div className="settings-screen__backdrop" aria-hidden="true" />
      <div className="settings-shell">
        <header className="settings-header">
          <button type="button" className="settings-back" onClick={onBack} aria-label="Voltar ao menu principal">
            <ArrowLeft size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Menu principal</span>
          </button>
          <div className="settings-heading">
            <Cog size={20} strokeWidth={1.6} aria-hidden="true" />
            <div>
              <p>DUEL ACADEMY · SYSTEM</p>
              <h1 id="settings-title">Configurações</h1>
            </div>
          </div>
        </header>

        <section className="settings-card" aria-labelledby="performance-title">
          <div className="settings-card__title">
            <span className="settings-card__eyebrow">PERFORMANCE</span>
            <h2 id="performance-title">Desempenho visual</h2>
            <p>Escolha quanto do espetáculo visual será usado durante os duelos, inclusive no Online PvP.</p>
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
            <span className="settings-card__eyebrow">FLUIDEZ</span>
            <h2 id="accessibility-title">Movimento reduzido</h2>
            <p>Encurta transições e reduz movimentos, preservando os comandos e as informações da partida.</p>
          </div>
          <button
            type="button"
            className={`settings-toggle${reducedMotion ? ' is-active' : ''}`}
            role="switch"
            aria-checked={reducedMotion}
            onClick={() => setReducedMotion(!reducedMotion)}
          >
            <span className="settings-toggle__track"><span /></span>
            <span><strong>{reducedMotion ? 'Ativado' : 'Desativado'}</strong><small>Aplicado globalmente ao menu, duelos e Online PvP.</small></span>
          </button>
        </section>

        <footer className="settings-footer">
          <span>As alterações são salvas automaticamente neste dispositivo.</span>
          <button type="button" className="settings-reset" onClick={resetSettings}>
            <RotateCcw size={14} strokeWidth={1.8} aria-hidden="true" /> Restaurar padrão
          </button>
        </footer>
      </div>
    </main>
  );
}
