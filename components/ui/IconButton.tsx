import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Phase B IconButton: a 44px (sm 40px) round/square icon target
 * with a required aria-label and an optional count badge. The
 * badge remounts on count change (keyed by the count) so the
 * pop animation replays — the header/bottom-nav micro-bounce.
 */
type IconButtonProps = {
  label: string;
  href?: string;
  onClick?: () => void;
  badge?: number;
  size?: "sm" | "md";
  shape?: "round" | "square";
  className?: string;
  children: ReactNode;
};

export default function IconButton({
  label,
  href,
  onClick,
  badge,
  size = "md",
  shape = "round",
  className = "",
  children,
}: IconButtonProps) {
  const cls = `uiicon uiicon--${size} uiicon--${shape}${className ? ` ${className}` : ""}`;
  const inner = (
    <>
      {children}
      {badge !== undefined && badge > 0 && (
        <span key={badge} className="uiicon__badge" aria-hidden>
          {badge}
        </span>
      )}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cls} aria-label={label} onClick={onClick}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} aria-label={label} onClick={onClick}>
      {inner}
    </button>
  );
}
