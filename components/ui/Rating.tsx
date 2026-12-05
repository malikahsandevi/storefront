/**
 * Phase B Rating stars: five SVG stars with the filled layer
 * clipped to the real average (half stars included), replacing
 * the old text-glyph stars on rebuilt surfaces. Always paired
 * by callers with the numeric average and review count.
 */
function Star({ filled }: { filled?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="14"
      height="14"
      aria-hidden
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    >
      <path d="M12 3.1l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.5l-5.3 2.7 1.1-5.8-4.3-4.1 5.9-.8z" />
    </svg>
  );
}

export default function Rating({
  rating,
  className = "",
}: {
  rating: number;
  className?: string;
}) {
  const value = Math.max(0, Math.min(5, rating));
  const stars = [0, 1, 2, 3, 4];
  return (
    <span
      className={`uirating ${className}`}
      role="img"
      aria-label={`Rated ${value.toFixed(1)} out of 5`}
    >
      <span className="uirating__base" aria-hidden>
        {stars.map((i) => (
          <Star key={i} />
        ))}
      </span>
      <span
        className="uirating__fill"
        style={{ width: `${(value / 5) * 100}%` }}
        aria-hidden
      >
        {stars.map((i) => (
          <Star key={i} filled />
        ))}
      </span>
    </span>
  );
}
