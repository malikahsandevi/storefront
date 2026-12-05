/**
 * Phase B Skeleton: a neutral block with a soft shimmer sweep
 * (transform-only, disabled under reduced-motion by the global
 * rule). Blocks mirror the real layout's boxes so loading never
 * shifts the page.
 */
export function Skeleton({
  width,
  height,
  radius = 12,
  className = "",
}: {
  width?: number | string;
  height?: number | string;
  radius?: number;
  className?: string;
}) {
  return (
    <span
      className={`uiskel ${className}`}
      style={{ width, height, borderRadius: radius }}
      aria-hidden
    />
  );
}

/** A product-card-shaped skeleton for grid loading states. */
export function ProductCardSkeleton() {
  return (
    <div className="pcard pcard--skel" aria-hidden>
      <Skeleton height="auto" radius={0} className="pcard__skel-media" />
      <div className="pcard__body">
        <Skeleton width="40%" height={10} radius={5} />
        <Skeleton width="85%" height={14} radius={6} />
        <Skeleton width="55%" height={14} radius={6} />
        <Skeleton width="50%" height={16} radius={6} />
        <Skeleton width="100%" height={40} radius={10} />
      </div>
    </div>
  );
}
