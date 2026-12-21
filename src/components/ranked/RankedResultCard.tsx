import { useEffect } from 'react';
import { useGameStore } from '../../store/gameStore';
import { useAuthStore } from '../../store/authStore';
import { getTierConfig } from '../../ranked/rankConfig';
import { useRankedStore } from '../../ranked/rankedStore';
import { RankStars } from './RankStars';

const CHANGE_COPY: Record<string, string> = { promotion: 'PROMOÇÃO!', demotion: 'Rebaixado', 'star-up': 'Nova estrela!', 'star-down': 'Estrela perdida' };

/** Resultado ranqueado da partida (calculado e gravado pelo servidor; aqui só exibimos o que ele confirmou). */
export function RankedResultCard() {
  const result = useGameStore((s) => s.rankedResult);
  const userId = useAuthStore((s) => s.user?.id);

  useEffect(() => {
    if (result && result.status === 'recorded' && userId) void useRankedStore.getState().refresh(userId, useRankedStore.getState().profile?.display_name ?? 'Duelista');
  }, [result, userId]);

  if (!result) return <div className="ranked-result ranked-result--pending" role="status"><small>Registrando resultado ranqueado…</small></div>;
  if (result.status !== 'recorded') {
    const text = result.status === 'void' ? 'Partida anulada: nenhum XP foi alterado.' : result.status === 'duplicate' ? 'Resultado já registrado.' : 'Não foi possível registrar o resultado agora. Se a partida foi válida, o servidor tentará novamente.';
    return <div className="ranked-result ranked-result--neutral" role="status"><small>{text}</small></div>;
  }
  const after = result.after;
  const delta = result.xpDelta ?? 0;
  return (
    <div className={`ranked-result ranked-result--${result.outcome}`} role="status" data-testid="ranked-result">
      <strong>{result.outcome === 'win' ? 'Vitória ranqueada' : 'Derrota ranqueada'} · {delta >= 0 ? '+' : ''}{delta} XP</strong>
      {result.change && CHANGE_COPY[result.change] ? <em>{CHANGE_COPY[result.change]}</em> : null}
      {after ? <span className="ranked-result__rank">{getTierConfig(after.tier).name}<RankStars stars={after.stars} size={16} /></span> : null}
    </div>
  );
}
