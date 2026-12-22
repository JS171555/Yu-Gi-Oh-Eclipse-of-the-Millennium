import { useEffect, useRef } from 'react';
import { getTierConfig } from '../../ranked/rankConfig';

type Props = { tier: number; size?: string; className?: string; /** Só a animação em loop, sem a entrada do emblema. */ loopOnly?: boolean };

/**
 * Emblema animado do elo. A biblioteca (GSAP + canvas) é carregada sob demanda, o ciclo de vida é
 * limpo ao trocar de elo/desmontar e, com "reduzir movimento" ativo, a própria animação mostra o estado final.
 * Enquanto carrega (ou se falhar) a imagem estática do elo permanece visível.
 */
export function RankEmblem({ tier, size = 'min(62vw, 320px)', className, loopOnly = false }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const config = getTierConfig(tier);
  const src = `/assets/ranked/rank-${config.key}.webp`;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let cancelled = false;
    let emblem: { destroy: () => void } | null = null;
    void Promise.all([import('../../lib/rank-emblem/RankEmblemAnimation'), import('../../lib/rank-emblem/rankPresets')])
      .then(([{ RankEmblemAnimation }, presets]) => {
        if (cancelled) return;
        const preset = ({ emerald: presets.EMERALD_PRESET, bronze: presets.BRONZE_PRESET, silver: presets.SILVER_PRESET, gold: presets.GOLD_PRESET, platinum: presets.PLATINUM_PRESET, legendary: presets.LEGENDARY_PRESET })[config.key];
        host.replaceChildren(); // remove a imagem estática: a animação desenha a sua
        const created = new RankEmblemAnimation(host, { src, size, ...preset, ...(loopOnly ? { autoplay: false } : {}) });
        emblem = created;
        if (loopOnly) void created.playLoop();
      })
      .catch((cause) => console.error('[ranked] emblema animado indisponível', cause));
    return () => { cancelled = true; emblem?.destroy(); host.replaceChildren(); };
  }, [config.key, src, size, loopOnly]);

  return (
    <div className={`rank-emblem${className ? ` ${className}` : ''}`} ref={hostRef} role="img" aria-label={`Emblema do elo ${config.name}`} style={{ width: size }}>
      <img className="rank-emblem__static" src={src} alt="" width={384} height={368} decoding="async" />
    </div>
  );
}
