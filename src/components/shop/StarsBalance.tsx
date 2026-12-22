/** Saldo de Stars (usa o mesmo WebP otimizado da estrela do PvP Ranqueado). */
export function StarsIcon({ size = 18 }: { size?: number }) {
  return <img className="shop-stars__icon" src="/assets/ranked/star.webp" alt="" width={size} height={size} decoding="async" draggable={false} />;
}

export function StarsBalance({ stars, label = 'Seu saldo' }: { stars: number; label?: string }) {
  return (
    <div className="shop-balance" role="status" aria-label={`${label}: ${stars} Stars`} data-testid="shop-balance">
      <StarsIcon size={26} />
      <span className="shop-balance__text"><small>{label}</small><strong>{stars.toLocaleString('pt-BR')}<em> Stars</em></strong></span>
    </div>
  );
}

export function StarsAmount({ value, className = '' }: { value: number; className?: string }) {
  return <span className={`shop-stars ${className}`}><StarsIcon size={15} /><b>{value.toLocaleString('pt-BR')}</b></span>;
}
