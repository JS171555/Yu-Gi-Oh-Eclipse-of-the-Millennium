import { memo, useState } from 'react';
import { db } from '../data';
import type { GuardianStarName } from '../types/card';
import { CARD_STAT_ICON_PATHS, STAR_INFO, attrClass, cardBadgeIconPath, cardIcon, cardTypeIconPath } from '../ui/labels';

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
  /** Exibe os ícones da carta; desative nas cartas compactas de mão, campo e editor. */
  showIcons?: boolean;
  /** Exibe ou oculta apenas os ícones ATK/DEF, preservando os demais ícones da carta. */
  showStatIcons?: boolean;
  /** Mostra o nível como uma fileira de estrelas abaixo do nome, da esquerda para a direita (como nas cartas oficiais). */
  showLevelStars?: boolean;
  /** Escreve ATK e DEF ao lado dos valores. */
  showStatLabels?: boolean;
  /** Oculta o badge e o texto superior de cartas Magic em prévias animadas. */
  hideMagicMetadata?: boolean;
  /** Substitui o rótulo de categoria Magic nesta instância da carta. */
  magicMetadataLabel?: string;
  /** Aplica a textura Fusion apenas quando esta instância foi obtida por fusão. */
  isFusionResult?: boolean;
  className?: string;
}

const ART_BASE: string | undefined = import.meta.env?.VITE_CARD_ART_BASE;

function Art({ cardId, Icon, useLocalArt, showIcons }: { cardId: number; Icon: ReturnType<typeof cardIcon>; useLocalArt: boolean; showIcons: boolean }) {
  const [failed, setFailed] = useState(false);
  const localArt = `/cards/${cardId}.jpg`;
  const artSrc = useLocalArt || !ART_BASE ? localArt : `${ART_BASE}/${cardId}.jpg`;
  if (artSrc && !failed) {
    return <img src={artSrc} alt="" loading="lazy" decoding="async" draggable={false} onError={() => setFailed(true)} />;
  }
  return showIcons ? <Icon aria-hidden strokeWidth={1.6} /> : null;
}

function CardIcon({ src, className }: { src: string; className: string }) {
  return <img className={className} src={src} alt="" aria-hidden="true" draggable={false} onError={(event) => { event.currentTarget.hidden = true; }} />;
}

/** Carta de proporção tradicional que escala por container query (funciona em qualquer tamanho). */
export const CardView = memo(function CardView({ cardId, faceDown = false, star, stats, useLocalArt = false, showIcons = true, showStatIcons = true, showLevelStars = false, showStatLabels = false, hideMagicMetadata = false, magicMetadataLabel, isFusionResult = false, className = '' }: CardViewProps) {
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
  const texture = isFusionResult
    ? 'fusion'
    : card.kind === 'monster'
      ? 'normal'
      : card.kind === 'magic' || card.kind === 'ritual'
        ? 'spell'
        : card.kind === 'equip'
          ? 'equip'
          : card.kind === 'trap'
            ? 'trap'
            : null;
  // Equip é subtipo de Spell: o rodapé mostra o atributo principal 魔, enquanto o badge superior identifica o subtipo.
  const footerAttributeIcon = card.kind === 'equip' || card.kind === 'ritual'
    ? '/card-icons/attributes/att_spell.png'
    : cardBadgeIconPath(card);
  const visibleStar = showIcons ? star : undefined;
  const official = showLevelStars;
  const levelStars = showLevelStars && isMonster ? Math.max(0, Math.min(12, Math.round(card.level))) : 0;
  const atk = stats?.atk ?? card.atk;
  const def = stats?.def ?? card.def;
  const tone = (now: number, base: number) => (now > base ? 'up' : now < base ? 'down' : '');
  return (
    <div className={`card-wrap ${className}`} aria-label={card.name}>
      <div className={`fm-card kind-${card.kind} ${attrClass(card)} ${texture ? `texture-${texture}` : ''}`} data-texture={texture ?? undefined}>
        <div className={`fm-card-name ${visibleStar ? 'fm-card-name--has-star' : ''}`}>
          {card.name}
          {official && showIcons ? <CardIcon src={cardBadgeIconPath(card)} className="fm-card-name-attribute" /> : null}
        </div>
        {official ? (
          <div className="fm-card-level" aria-hidden="true" data-level={levelStars}>
            {Array.from({ length: levelStars }, (_, i) => <img key={i} src={CARD_STAT_ICON_PATHS.level} alt="" draggable={false} />)}
            {!isMonster ? <span className="fm-card-level-label">{card.kind === 'magic' ? '[Magic Card]' : card.kind === 'trap' ? '[Trap Card]' : card.kind === 'equip' ? '[Equip Card]' : '[Spell Card]'}</span> : null}
            {!isMonster && showIcons && cardTypeIconPath(card) ? <CardIcon src={cardTypeIconPath(card)!} className="fm-card-level-type" /> : null}
          </div>
        ) : null}
        <div className="fm-card-art">
          <Art cardId={card.id} Icon={Icon} useLocalArt={useLocalArt} showIcons={showIcons} />
        </div>
        {!(hideMagicMetadata && card.kind === 'magic') && !(official && !isMonster) ? (
          <div className={`fm-card-meta ${official && isMonster ? 'fm-card-meta--type-left' : ''}`}>
            {official && isMonster ? null : <span className="fm-card-meta-item">
              {showIcons && !(card.kind === 'magic' && magicMetadataLabel) ? <CardIcon src={cardBadgeIconPath(card)} className="fm-card-badge-icon" /> : null}
              {isMonster ? (levelStars > 0 ? '' : `★${card.level}`) : card.kind === 'magic' ? (magicMetadataLabel ?? 'MAGIA') : card.kind === 'equip' ? 'EQUIP' : card.kind === 'ritual' ? 'RITUAL' : 'TRAP'}
            </span>}
            {official && !isMonster ? null : <span className="fm-card-meta-item">
              {showIcons && cardTypeIconPath(card) ? <CardIcon src={cardTypeIconPath(card)!} className="fm-card-type-icon" /> : null}
              {isMonster ? card.type : ''}
            </span>}
          </div>
        ) : null}
        {isMonster ? (
          <div className="fm-card-stats">
            <span className={`fm-card-stat ${tone(atk, card.atk)}`}>{showIcons && showStatIcons ? <CardIcon src={CARD_STAT_ICON_PATHS.atk} className="fm-card-stat-icon" /> : null}{showStatLabels ? <span className="fm-card-stat-label">ATK</span> : null}{atk}</span>
            /
            <span className={`fm-card-stat ${tone(def, card.def)}`}>{showIcons && showStatIcons ? <CardIcon src={CARD_STAT_ICON_PATHS.def} className="fm-card-stat-icon" /> : null}{showStatLabels ? <span className="fm-card-stat-label">DEF</span> : null}{def}</span>
          </div>
        ) : card.kind === 'magic' || card.kind === 'equip' || card.kind === 'ritual' || card.kind === 'trap' ? (
          <div className="fm-card-stats fm-card-stats--label fm-card-stats--attribute">
            <CardIcon src={footerAttributeIcon} className="fm-card-attribute-icon" />
          </div>
        ) : null}
        {visibleStar ? <span className="fm-card-star" title={STAR_INFO[visibleStar].pt}>{STAR_INFO[visibleStar].glyph}</span> : null}
      </div>
    </div>
  );
});
