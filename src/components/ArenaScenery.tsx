import { IONA_DUELIST_ID } from '../data';

export type DuelSceneryId = 'simon' | 'iona';

export interface DuelScenery {
  id: DuelSceneryId;
  desktopSrc: string;
  mobileSrc: string;
}

export const SIMON_DUEL_SCENERY: DuelScenery = {
  id: 'simon',
  desktopSrc: '/assets/intro/temple-night-simon.webp',
  mobileSrc: '/assets/intro/temple-night-simon.webp',
};

export const IONA_DUEL_SCENERY: DuelScenery = {
  id: 'iona',
  desktopSrc: '/assets/intro/iona-atlantis-desktop.webp',
  mobileSrc: '/assets/intro/iona-atlantis-mobile.webp',
};

export function getDuelScenery(opponentId: number): DuelScenery {
  return opponentId === IONA_DUELIST_ID ? IONA_DUEL_SCENERY : SIMON_DUEL_SCENERY;
}

/**
 * Cenário narrativo do oponente como pano de fundo do duelo.
 * A camada é decorativa e fica atrás de toda a interface da Arena.
 */
export function ArenaScenery({ opponentId }: { opponentId: number }) {
  const scenery = getDuelScenery(opponentId);

  return (
    <div
      className={`arena-scenery arena-scenery--${scenery.id}`}
      data-testid="arena-scenery"
      data-scenery={scenery.id}
      aria-hidden="true"
    >
      <picture>
        <source media="(max-width: 767px) and (orientation: portrait)" srcSet={scenery.mobileSrc} />
        <img className="arena-scenery__image" src={scenery.desktopSrc} alt="" draggable={false} />
      </picture>
      <span className="arena-scenery__veil" />
    </div>
  );
}
