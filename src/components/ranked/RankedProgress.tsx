import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGameStore } from '../../store/gameStore';
import { useAuthStore } from '../../store/authStore';
import { getTierConfig } from '../../ranked/rankConfig';
import { useRankedStore } from '../../ranked/rankedStore';
import { planXpAnimation } from '../../ranked/resultAnimation';
import type { RankState } from '../../ranked/rankProgression';
import { RankStars } from './RankStars';

const BADGES: Record<string, string> = { promotion: 'PROMOÇÃO!', demotion: 'REBAIXADO', 'star-up': 'NOVA ESTRELA!', 'star-down': 'ESTRELA PERDIDA' };

function burst(host: HTMLElement, color: string, count: number): void {
  for (let i = 0; i < count; i += 1) {
    const spark = document.createElement('i');
    spark.className = 'ranked-progress__spark';
    spark.style.background = color;
    host.appendChild(spark);
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const distance = 50 + Math.random() * 60;
    gsap.fromTo(spark, { x: 0, y: 0, scale: 1, opacity: 1 }, { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, scale: 0, opacity: 0, duration: 0.8 + Math.random() * 0.4, ease: 'power2.out', onComplete: () => spark.remove() });
  }
}

/**
 * Bloco de progressão ranqueada DENTRO do card de resultado: número de XP em contagem, barra que enche/esvazia,
 * estrelas que acendem/apagam, promoção/rebaixamento com troca de emblema. Os valores são os confirmados pelo servidor.
 */
export function RankedProgress({ onPromotion }: { onPromotion?: (info: { from: number; to: number; stars: number }) => void }) {
  const result = useGameStore((s) => s.rankedResult);
  const userId = useAuthStore((s) => s.user?.id);
  const [view, setView] = useState<{ tier: number; stars: number } | null>(null);
  const [badge, setBadge] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const deltaRef = useRef<HTMLSpanElement>(null);
  const emblemRef = useRef<HTMLImageElement>(null);
  const starsRef = useRef<HTMLDivElement>(null);
  const pulse = useRef<{ kind: 'up' | 'down'; index: number } | null>(null);

  const recorded = result?.status === 'recorded' && result.before && result.after ? result : null;

  useEffect(() => {
    if (recorded && userId) void useRankedStore.getState().refresh(userId, useRankedStore.getState().profile?.display_name ?? 'Duelista');
  }, [recorded, userId]);

  useEffect(() => {
    if (!recorded || !recorded.before || !recorded.after) return undefined;
    const before = recorded.before as RankState;
    const after = recorded.after as RankState;
    const won = recorded.outcome === 'win';
    const delta = recorded.xpDelta ?? 0;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let tier: number = before.tier;
    const paint = (f: number): void => {
      const xps = getTierConfig(tier).xpPerStar;
      if (fillRef.current) fillRef.current.style.width = `${Math.round(f * 100)}%`;
      if (labelRef.current) labelRef.current.textContent = `${Math.round(f * xps)} / ${xps} XP`;
    };
    const setDelta = (value: number): void => { if (deltaRef.current) deltaRef.current.textContent = `${value >= 0 ? '+' : '−'}${Math.abs(Math.round(value))} XP`; };
    const finalFraction = Math.max(0, Math.min(1, after.xp / getTierConfig(after.tier).xpPerStar));

    setView({ tier: before.tier, stars: before.stars });
    setBadge(null);
    if (reduce) {
      tier = after.tier;
      setView({ tier: after.tier, stars: after.stars });
      setDelta(delta);
      paint(finalFraction);
      if (recorded.change && BADGES[recorded.change]) setBadge(BADGES[recorded.change]);
      if (recorded.change === 'promotion') onPromotion?.({ from: before.tier, to: after.tier, stars: after.stars });
      return undefined;
    }

    const color = won ? '#ffd479' : '#ff6b6b';
    const proxy = { f: 0, n: 0 };
    const startFraction = Math.max(0, Math.min(1, before.xp / getTierConfig(before.tier).xpPerStar));
    proxy.f = startFraction;
    paint(startFraction);
    setDelta(0);
    const tl = gsap.timeline({ delay: 0.45 });
    // 1) número de XP em contagem
    tl.to(proxy, { n: delta, duration: 0.9, ease: 'power2.out', onUpdate: () => setDelta(proxy.n) }, 0);
    tl.fromTo(deltaRef.current, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2.2)' }, 0);
    // 2) barra, etapa a etapa
    for (const step of planXpAnimation(before, after, recorded.change ?? 'none', won)) {
      if (step.type === 'fill' || step.type === 'drain') {
        tl.fromTo(proxy, { f: step.from }, { f: step.to, duration: Math.max(0.25, Math.abs(step.to - step.from) * 1.4), ease: step.type === 'fill' ? 'power2.inOut' : 'power1.in', onUpdate: () => paint(proxy.f) });
      } else if (step.type === 'reset') {
        tl.call(() => { proxy.f = step.to; paint(step.to); });
      } else if (step.type === 'star-up') {
        tl.call(() => { pulse.current = { kind: 'up', index: step.stars - 1 }; setView((v) => ({ tier: v?.tier ?? before.tier, stars: step.stars })); setBadge(BADGES['star-up']); if (rootRef.current) burst(rootRef.current, color, 14); });
        tl.to({}, { duration: 0.5 });
      } else if (step.type === 'star-down') {
        tl.call(() => { pulse.current = { kind: 'down', index: step.stars }; setView((v) => ({ tier: v?.tier ?? before.tier, stars: step.stars })); setBadge(BADGES['star-down']); });
        tl.to({}, { duration: 0.45 });
      } else {
        // promoção/rebaixamento: o emblema troca com impacto e a barra do novo elo começa do zero
        tl.to(emblemRef.current, { scale: 1.25, filter: `brightness(2.2) drop-shadow(0 0 18px ${color})`, duration: 0.25, ease: 'power2.out' });
        tl.call(() => {
          tier = step.tier;
          setView({ tier: step.tier, stars: step.stars });
          setBadge(BADGES[step.type]);
          if (rootRef.current) burst(rootRef.current, color, step.type === 'promotion' ? 26 : 10);
        });
        tl.fromTo(emblemRef.current, { scale: step.type === 'promotion' ? 0.7 : 1.15, rotate: step.type === 'demotion' ? -6 : 0 }, { scale: 1, rotate: 0, filter: 'none', duration: 0.6, ease: 'elastic.out(1, .55)' });
        tl.call(() => paint(0));
      }
    }
    tl.call(() => { tier = after.tier; paint(finalFraction); setView({ tier: after.tier, stars: after.stars }); });
    if (recorded.change === 'promotion') tl.call(() => onPromotion?.({ from: before.tier, to: after.tier, stars: after.stars }), undefined, '+=0.8');
    return () => { tl.kill(); };
  }, [recorded]); // eslint-disable-line react-hooks/exhaustive-deps

  // pop da estrela que acendeu / tremor da que apagou
  useEffect(() => {
    const event = pulse.current;
    pulse.current = null;
    if (!event || !starsRef.current) return;
    const star = starsRef.current.querySelectorAll('.rank-stars__star')[event.index];
    if (!star) return;
    if (event.kind === 'up') gsap.fromTo(star, { scale: 2.1, rotate: -25 }, { scale: 1, rotate: 0, duration: 0.7, ease: 'elastic.out(1, .5)' });
    else gsap.fromTo(star, { x: -4 }, { x: 0, duration: 0.5, ease: 'elastic.out(1.2, .3)' });
  }, [view]);

  if (!result) {
    return <div className="ranked-progress ranked-progress--pending" role="status" aria-live="polite"><span className="ranked-progress__skeleton" aria-hidden="true" /><small>Registrando seu XP ranqueado…</small></div>;
  }
  if (!recorded) {
    const text = result.status === 'void' ? 'Partida anulada: nenhum XP foi alterado.' : result.status === 'duplicate' ? 'Este resultado já foi registrado.' : 'Não foi possível registrar o XP agora. O servidor tentará novamente; confira seu perfil em instantes.';
    return <div className="ranked-progress ranked-progress--neutral" role="status"><small>{text}</small></div>;
  }

  const shown = view ?? { tier: recorded.before?.tier ?? 1, stars: recorded.before?.stars ?? 1 };
  const tier = getTierConfig(shown.tier);
  const won = recorded.outcome === 'win';
  return (
    <div ref={rootRef} className={`ranked-progress ${won ? 'is-win' : 'is-loss'}`} data-testid="ranked-progress" role="status" aria-live="polite">
      <span ref={deltaRef} className="ranked-progress__delta" data-testid="ranked-xp-delta">{(recorded.xpDelta ?? 0) >= 0 ? '+' : '−'}{Math.abs(recorded.xpDelta ?? 0)} XP</span>
      <div className="ranked-progress__rank">
        <img ref={emblemRef} className="ranked-progress__emblem" src={`/assets/ranked/rank-${tier.key}.webp`} alt="" width={64} height={61} decoding="async" />
        <div className="ranked-progress__rank-copy">
          <strong>{tier.name}</strong>
          <div ref={starsRef}><RankStars stars={shown.stars} size={22} /></div>
        </div>
      </div>
      <div className="ranked-progress__bar" role="progressbar" aria-label="XP ranqueado" aria-valuemin={0} aria-valuemax={tier.xpPerStar}>
        <div ref={fillRef} className="ranked-progress__fill" />
      </div>
      <span ref={labelRef} className="ranked-progress__label" />
      <p className={`ranked-progress__badge${badge ? ' is-on' : ''}`} aria-hidden={!badge}>{badge ?? '\u00a0'}</p>
    </div>
  );
}
