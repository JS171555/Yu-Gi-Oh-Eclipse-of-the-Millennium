import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { getTierConfig } from '../../ranked/rankConfig';
import { RankEmblem } from './RankEmblem';
import { RankStars } from './RankStars';

/** Cor de destaque de cada elo (alinhada aos presets do emblema). */
const ACCENT: Record<string, string> = { emerald: '#39ff7a', bronze: '#ff8a1f', silver: '#a8d8ff', gold: '#ffc233', platinum: '#4cc9ff', legendary: '#ff7a2e' };
const PARTICLES = 34;

/**
 * Cerimônia de promoção: o emblema antigo carrega energia, um clarão revela o novo elo (com a animação
 * do emblema), onda de choque + partículas, e o nome do elo aparece com a estrela inicial.
 * Fecha com o botão, toque no fundo ou Esc. Com "reduzir movimento": só o estado final, sem efeitos.
 */
export function PromotionCeremony({ fromTier, toTier, stars, onClose }: { fromTier: number; toTier: number; stars: number; onClose: () => void }) {
  const from = getTierConfig(fromTier);
  const to = getTierConfig(toTier);
  const accent = ACCENT[to.key] ?? '#ffd479';
  const [phase, setPhase] = useState<'charge' | 'reveal'>(() => (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'reveal' : 'charge'));
  const [closing, setClosing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const oldRef = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const q = <T extends Element>(selector: string): T[] => Array.from(root.querySelectorAll<T>(selector));
    if (reduce) {
      gsap.set(q('.promo__reveal, .promo__stats, .promo__actions'), { opacity: 1 });
      buttonRef.current?.focus();
      return undefined;
    }
    const tl = gsap.timeline();
    tl.fromTo(q('.promo__veil'), { opacity: 0 }, { opacity: 1, duration: 0.55, ease: 'power1.out' }, 0);
    tl.fromTo(oldRef.current, { scale: 0.86, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: 'power2.out' }, 0.15);
    // carga: anéis convergem, emblema vibra e brilha
    q<HTMLElement>('.promo__charge').forEach((ring, i) => tl.fromTo(ring, { scale: 2.6, opacity: 0 }, { scale: 0.25, opacity: 0.9, duration: 0.85, ease: 'power2.in' }, 0.7 + i * 0.28));
    tl.to(oldRef.current, { filter: `brightness(2.4) drop-shadow(0 0 26px ${accent})`, duration: 1.1, ease: 'power2.in' }, 0.7);
    tl.to(oldRef.current, { x: '+=3', yoyo: true, repeat: 15, duration: 0.05, ease: 'none' }, 0.8);
    // clarão: troca de emblema no pico
    tl.to(flashRef.current, { opacity: 1, duration: 0.14, ease: 'power2.in' }, 1.95);
    tl.call(() => setPhase('reveal'), undefined, 2.09);
    tl.to(flashRef.current, { opacity: 0, duration: 0.7, ease: 'power2.out' }, 2.12);
    tl.fromTo(q('.promo__reveal'), { opacity: 0, scale: 0.55 }, { opacity: 1, scale: 1, duration: 0.9, ease: 'elastic.out(1, .6)' }, 2.1);
    // onda de choque + partículas
    q<HTMLElement>('.promo__shock').forEach((ring, i) => tl.fromTo(ring, { scale: 0.2, opacity: 0.9 }, { scale: 3.2, opacity: 0, duration: 1.3, ease: 'power2.out' }, 2.1 + i * 0.16));
    tl.fromTo(q('.promo__rays'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out' }, 2.1);
    q<HTMLElement>('.promo__spark').forEach((spark, i) => {
      const angle = (Math.PI * 2 * i) / PARTICLES + Math.random() * 0.4;
      const distance = 140 + Math.random() * 260;
      tl.fromTo(spark, { x: 0, y: 0, scale: 1, opacity: 1 }, { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance - 30, scale: 0, opacity: 0, duration: 1.2 + Math.random() * 1.1, ease: 'power3.out' }, 2.1);
    });
    // texto
    tl.fromTo(q('.promo__eyebrow'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 2.5);
    tl.fromTo(q('.promo__name'), { opacity: 0, letterSpacing: '0.7em', filter: 'blur(8px)' }, { opacity: 1, letterSpacing: '0.16em', filter: 'blur(0px)', duration: 1.1, ease: 'power3.out' }, 2.6);
    tl.fromTo(q('.promo__stats'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }, 3.3);
    tl.fromTo(q('.promo__star'), { scale: 2.4, opacity: 0, rotate: -30 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.8, ease: 'elastic.out(1, .5)' }, 3.5);
    tl.fromTo(q('.promo__actions'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', onComplete: () => buttonRef.current?.focus() }, 4.0);
    return () => { tl.kill(); };
  }, [accent]);

  useEffect(() => () => { if (closeTimer.current !== null) window.clearTimeout(closeTimer.current); }, []);

  function close(): void {
    if (closing) return;
    setClosing(true);
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    closeTimer.current = window.setTimeout(onClose, reduce ? 0 : 380);
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div ref={rootRef} className={`promo${closing ? ' is-closing' : ''}`} style={{ ['--promo-accent' as string]: accent }} role="dialog" aria-modal="true" aria-label={`Promoção para ${to.name}`} data-testid="promotion-ceremony" onClick={(event) => { if (event.target === event.currentTarget || (event.target as HTMLElement).classList.contains('promo__veil')) close(); }}>
      <div className="promo__veil" aria-hidden="true" />
      <div className="promo__rays" aria-hidden="true" />
      <div className="promo__stage">
        {phase === 'charge' ? (
          <div ref={oldRef} className="promo__old" aria-hidden="true">
            <img src={`/assets/ranked/rank-${from.key}.webp`} alt="" width={288} height={276} decoding="async" />
          </div>
        ) : (
          <div className="promo__reveal"><RankEmblem tier={toTier} size="min(64vw, 300px)" /></div>
        )}
        <span className="promo__charge" aria-hidden="true" /><span className="promo__charge" aria-hidden="true" /><span className="promo__charge" aria-hidden="true" />
        <span className="promo__shock" aria-hidden="true" /><span className="promo__shock" aria-hidden="true" />
        <div className="promo__sparks" aria-hidden="true">{Array.from({ length: PARTICLES }, (_, i) => <i key={i} className="promo__spark" />)}</div>
      </div>
      <div className="promo__copy">
        <p className="promo__eyebrow">PROMOÇÃO</p>
        <h2 className="promo__name">{to.name}</h2>
        <div className="promo__stats">
          <span className="promo__path">{from.name} <b aria-hidden="true">→</b> {to.name}</span>
          <span className="promo__star"><RankStars stars={stars} size={26} /></span>
          <small>Novo elo, {stars} estrela. Continue vencendo para subir.</small>
        </div>
        <div className="promo__actions"><button ref={buttonRef} type="button" className="promo__button btn-gold" onClick={close}>Continuar</button></div>
      </div>
      <div ref={flashRef} className="promo__flash" aria-hidden="true" />
    </div>
  );
}
