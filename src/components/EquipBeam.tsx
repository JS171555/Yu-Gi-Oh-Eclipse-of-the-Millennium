import { useEffect, useLayoutEffect, useState } from 'react';
import { db } from '../data';
import { useUiStore } from '../ui/uiStore';
import type { GameState } from '../types/game';

interface BeamPlan {
  /** Muda quando origem ou alvo mudam: reinicia a animação de entrada. */
  key: string;
  source: string;
  target: string;
}

/** Feixe só existe para equipamento compatível já escolhido (mão ou carta baixada) e monstro próprio alvo. */
function useBeamPlan(game: GameState): BeamPlan | null {
  const selection = useUiStore((s) => s.selection);
  const fieldTarget = useUiStore((s) => s.fieldTarget);
  const focus = useUiStore((s) => s.focus);
  const equipActivationTarget = useUiStore((s) => s.equipActivationTarget);
  const invocationInProgress = useUiStore((s) => s.invocationInProgress);
  if (game.active !== 'player' || game.phase !== 'main' || invocationInProgress) return null;
  const me = game.players.player;

  // Equipamento da mão + monstro escolhido como alvo.
  if (selection.length === 1 && fieldTarget !== null) {
    const equipId = me.hand[selection[0]];
    const monster = me.monsters[fieldTarget];
    if (equipId !== undefined && monster && db.findCard(equipId)?.kind === 'equip' && db.canEquip(monster.cardId, equipId)) {
      return { key: `hand-${selection[0]}-${fieldTarget}`, source: `hand-card-${selection[0]}`, target: `player-monster-${fieldTarget}` };
    }
  }

  // Equipamento já baixado + monstro escolhido para ativar.
  if (focus?.kind === 'spell' && focus.owner === 'player' && equipActivationTarget !== null) {
    const spell = me.spells[focus.slot];
    const monster = me.monsters[equipActivationTarget];
    if (spell?.faceDown && monster && db.findCard(spell.cardId)?.kind === 'equip' && db.canEquip(monster.cardId, spell.cardId)) {
      return { key: `set-${focus.slot}-${equipActivationTarget}`, source: `player-spell-${focus.slot}`, target: `player-monster-${equipActivationTarget}` };
    }
  }
  return null;
}

interface Geometry { x: number; y: number; length: number; angle: number }

function center(testId: string): { x: number; y: number } | null {
  const element = document.querySelector<HTMLElement>(`[data-testid="${testId}"]`);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function measure(plan: BeamPlan): Geometry | null {
  const a = center(plan.source);
  const b = center(plan.target);
  if (!a || !b) return null;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (length < 4) return null;
  return { x: a.x, y: a.y, length, angle: Math.atan2(dy, dx) };
}

/**
 * Feixe de luz do centro do equipamento ao centro do monstro escolhido.
 * Só usa transform/opacity (camada própria, sem filtros nem blur); a geometria é remedida
 * apenas enquanto o layout pode se mover (entrada da carta, resize), não a cada quadro.
 */
export function EquipBeam({ game }: { game: GameState }) {
  const plan = useBeamPlan(game);
  const [geometry, setGeometry] = useState<Geometry | null>(null);
  const planKey = plan?.key ?? null;

  useLayoutEffect(() => {
    if (!plan) { setGeometry(null); return undefined; }
    const update = () => {
      const next = measure(plan);
      setGeometry((prev) => (
        next && prev && Math.abs(prev.x - next.x) < 0.5 && Math.abs(prev.y - next.y) < 0.5 && Math.abs(prev.length - next.length) < 0.5 && Math.abs(prev.angle - next.angle) < 0.001
          ? prev : next
      ));
    };
    update();
    // A carta da mão sobe e o painel abre com transições: acompanha por ~700 ms e em resize/scroll.
    let frame = 0;
    const end = performance.now() + 700;
    const tick = () => { update(); if (performance.now() < end) frame = window.requestAnimationFrame(tick); };
    frame = window.requestAnimationFrame(tick);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planKey]);

  useEffect(() => { if (!planKey) setGeometry(null); }, [planKey]);

  if (!plan || !geometry) return null;
  return (
    <div
      key={plan.key}
      className="equip-beam"
      data-testid="equip-beam"
      aria-hidden="true"
      style={{ left: geometry.x, top: geometry.y, width: geometry.length, transform: `rotate(${geometry.angle}rad)` }}
    >
      <span className="equip-beam__aura" />
      <span className="equip-beam__core" />
      <span className="equip-beam__flow"><i /></span>
      <span className="equip-beam__node equip-beam__node--from" />
      <span className="equip-beam__node equip-beam__node--to" />
    </div>
  );
}
