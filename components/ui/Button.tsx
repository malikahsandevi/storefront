import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Phase B Button (docs/DESIGN_SYSTEM.md §3): variants
 * primary / secondary / ghost / danger, sizes sm 36 / md 44 /
 * lg 52, `loading` shows a spinner and disables. Renders a
 * <Link> when `href` is given, a <button> otherwise. Styling
 * lives in the `.uibtn` block of globals.css (token-driven).
 */
type ButtonProps = {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
};

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  href,
  type = "button",
  onClick,
  className = "",
  children,
  ariaLabel,
}: ButtonProps) {
  const cls = `uibtn uibtn--${variant} uibtn--${size}${className ? ` ${className}` : ""}`;
  const content = (
    <>
      {loading && <span className="uispin" aria-hidden />}
      {children}
    </>
  );
  if (href && !disabled && !loading) {
    return (
      <Link href={href} className={cls} aria-label={ariaLabel} onClick={onClick}>
        {content}
      </Link>
    );
  }
  return (
    <button
      type={type}
      className={cls}
      disabled={disabled || loading}
      onClick={onClick}
      aria-label={ariaLabel}
      aria-busy={loading || undefined}
    >
      {content}
    </button>
  );
}
