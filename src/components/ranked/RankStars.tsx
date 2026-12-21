import { STARS_PER_TIER } from '../../ranked/rankConfig';

export function RankStars({ stars, size = 30 }: { stars: number; size?: number }) {
  return (
    <div className="rank-stars" role="img" aria-label={`${stars} de ${STARS_PER_TIER} estrelas`}>
      {Array.from({ length: STARS_PER_TIER }, (_, index) => (
        <img key={index} className={`rank-stars__star${index < stars ? ' is-lit' : ''}`} src="/assets/ranked/star.webp" alt="" width={size} height={size} loading="lazy" decoding="async" />
      ))}
    </div>
  );
}
