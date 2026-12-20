import { useEffect, useRef, useState } from 'react';
import type { PyramidAnimation } from '../lib/pyramid-animation/PyramidAnimation';

const PYRAMID_SRC = { off: '/assets/menu/piramide-apagada.jpg', lit: '/assets/menu/piramide-acesa.jpg' };

/**
 * Fundo animado da opção EXTRA (Ancient Mysteries) do menu circular.
 * Mesmo comportamento do templo da Demo: apagado por padrão, atrás do texto e do ícone;
 * com `active` a pirâmide acende (porta, contorno e cristal) e ganha destaque.
 * A animação é carregada sob demanda (code-splitting).
 */
export function PyramidOrbBackdrop({ active }: { active: boolean }) {
  const host = useRef<HTMLSpanElement>(null);
  const anim = useRef<PyramidAnimation | null>(null);
  const activeRef = useRef(active);
  const [ready, setReady] = useState(false);
  activeRef.current = active;

  useEffect(() => {
    let cancelled = false;
    let instance: PyramidAnimation | null = null;
    import('../lib/pyramid-animation/PyramidAnimation')
      .then(({ PyramidAnimation }) => PyramidAnimation.create({ container: host.current!, src: PYRAMID_SRC, active: false }))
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
    <span className={`main-menu__orb-temple main-menu__orb-pyramid${ready ? ' is-ready' : ''}${active ? ' is-active' : ''}`} aria-hidden="true">
      <span className="main-menu__orb-temple-art" ref={host} />
      <span className="main-menu__orb-temple-shade" />
    </span>
  );
}
