import { useEffect, useRef, useState } from 'react';
import type { TempleAnimation } from '../lib/temple-animation/TempleAnimation';

const TEMPLE_SRC = '/assets/menu/templo.webp';

/**
 * Fundo animado da opção DEMO do menu circular.
 * Fica dentro do círculo, atrás do texto e do ícone. Apagado (baixa opacidade) por padrão;
 * com `active` a animação do templo é disparada e o fundo ganha destaque.
 * A animação é carregada sob demanda (code-splitting) para não pesar a abertura do menu.
 */
export function TempleOrbBackdrop({ active }: { active: boolean }) {
  const host = useRef<HTMLSpanElement>(null);
  const anim = useRef<TempleAnimation | null>(null);
  const activeRef = useRef(active);
  const [ready, setReady] = useState(false);
  activeRef.current = active;

  useEffect(() => {
    let cancelled = false;
    let instance: TempleAnimation | null = null;
    import('../lib/temple-animation/TempleAnimation')
      .then(({ TempleAnimation }) => TempleAnimation.create({ container: host.current!, src: TEMPLE_SRC, active: false }))
      .then((created) => {
        if (cancelled) return created.destroy();
        instance = anim.current = created;
        // Se o clique veio antes do carregamento terminar, a animação começa já acesa.
        if (activeRef.current) created.setActive(true);
        setReady(true);
      })
      .catch(() => { /* sem o fundo o menu continua funcional */ });
    return () => {
      cancelled = true;
      instance?.destroy();
      anim.current = null;
    };
  }, []);

  useEffect(() => {
    anim.current?.setActive(active);
  }, [active]);

  return (
    <span className={`main-menu__orb-temple${ready ? ' is-ready' : ''}${active ? ' is-active' : ''}`} aria-hidden="true">
      <span className="main-menu__orb-temple-art" ref={host} />
      <span className="main-menu__orb-temple-shade" />
    </span>
  );
}
