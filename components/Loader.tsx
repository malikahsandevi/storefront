// The store's own loader: a brand-coloured double ring with a
// pulsing centre dot and bouncing dots — no browser-default
// spinner anywhere. Styles live in globals.css (.sf-loader).

export default function Loader({
  label = "Loading",
  className = "",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={`sf-loader ${className}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <span className="sf-loader__ring" aria-hidden>
        <span className="sf-loader__dot" />
      </span>
      <span className="sf-loader__label">
        {label}
        <span className="sf-loader__dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
      </span>
    </div>
  );
}
