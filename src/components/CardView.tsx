import { memo, useState } from 'react';
import { db } from '../data';
import type { GuardianStarName } from '../types/card';
import { STAR_INFO, attrClass, cardBadgeIconPath, cardIcon, cardMonsterTypeIconPath, cardTemplatePath } from '../ui/labels';

export interface CardViewProps {
  /** null = carta de verso (oculta). */
  cardId: number | null;
  faceDown?: boolean;
  /** Estrela guardiã escolhida (mostrada em cartas de campo). */
  star?: GuardianStarName;
  /** ATK/DEF efetivos (com equips/terreno); omitido = valores base. */
  stats?: { atk: number; def: number };
  /** Usa a arte local em public/cards para esta instância da carta. */
  useLocalArt?: boolean;
  className?: string;
}

const ART_BASE: string | undefined = import.meta.env?.VITE_CARD_ART_BASE;

function Art({ cardId, Icon, useLocalArt }: { cardId: number; Icon: ReturnType<typeof cardIcon>; useLocalArt: boolean }) {
  const [failed, setFailed] = useState(false);
  const localArt = `/cards/${cardId}.jpg`;
  const artSrc = useLocalArt || !ART_BASE ? localArt : `${ART_BASE}/${cardId}.jpg`;
  if (artSrc && !failed) {
    return <img src={artSrc} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} />;
  }
  return <Icon aria-hidden strokeWidth={1.6} />;
}

/** Carta de proporção tradicional que escala por container query (funciona em qualquer tamanho). */
export const CardView = memo(function CardView({ cardId, faceDown = false, star, stats, useLocalArt = false, className = '' }: CardViewProps) {
  // Carta oculta do oponente no PvP chega com cardId 0: sempre mostra o verso, nunca consulta o catálogo.
  const card = cardId === null || faceDown ? undefined : db.findCard(cardId);
  if (!card) {
    return (
      <div className={`card-wrap ${className}`} aria-label="Carta virada para baixo">
        <div className="fm-card-back" />
      </div>
    );
  }
  const Icon = cardIcon(card);
  const isMonster = card.kind === 'monster';
  const isFusion = isMonster && db.isFusionCard(card.id);
  const templatePath = cardTemplatePath(card, isFusion);
  const badgeIconPath = cardBadgeIconPath(card);
  const monsterTypeIconPath = cardMonsterTypeIconPath(card);
  const atk = stats?.atk ?? card.atk;
  const def = stats?.def ?? card.def;
  const tone = (now: number, base: number) => (now > base ? 'up' : now < base ? 'down' : '');
  return (
    <div className={`card-wrap ${className}`} aria-label={card.name}>
      <div className={`fm-card kind-${card.kind}${isFusion ? ' kind-fusion' : ''} ${attrClass(card)}`}>
        <img className="fm-card-template" src={templatePath} alt="" aria-hidden="true" />
        <div className={`fm-card-name ${star ? 'fm-card-name--has-star' : ''}`}><span>{card.name}</span></div>
        {badgeIconPath ? <img className="fm-card-badge" src={badgeIconPath} alt="" aria-hidden="true" /> : null}
        <div className="fm-card-art">
          <Art cardId={card.id} Icon={Icon} useLocalArt={useLocalArt} />
        </div>
        <div className="fm-card-meta">
          <span>{isMonster ? `★${card.level}` : card.kind === 'magic' ? 'MAGIA' : card.kind === 'equip' ? 'EQUIP' : card.kind === 'ritual' ? 'RITUAL' : 'TRAP'}</span>
          <span className="fm-card-meta__type">{monsterTypeIconPath ? <img src={monsterTypeIconPath} alt="" aria-hidden="true" /> : null}{isMonster ? card.type : ''}</span>
        </div>
        {isMonster ? (
          <div className="fm-card-stats">
            <span className={tone(atk, card.atk)}><img src="/card-icons/stats/stat_atk.png" alt="" aria-hidden="true" />{atk}</span>/<span className={tone(def, card.def)}><img src="/card-icons/stats/stat_def.png" alt="" aria-hidden="true" />{def}</span>
          </div>
        ) : card.kind === 'magic' || card.kind === 'equip' ? (
          <div className="fm-card-stats fm-card-stats--label">
            {card.kind === 'magic' ? 'MAGIC' : 'EQUIP'}
          </div>
        ) : null}
        {star ? <span className="fm-card-star" title={STAR_INFO[star].pt}>{STAR_INFO[star].glyph}</span> : null}
      </div>
    </div>
  );
});
