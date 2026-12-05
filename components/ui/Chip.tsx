import Link from "next/link";
import type { ReactNode } from "react";
import { IconClose } from "../icons";

/**
 * Phase B Chip: a selectable pill for filters and category
 * shortcuts. Selected = primary fill. The removable variant
 * (active filters) shows an × that calls `onRemove`; without it
 * the chip is a plain link/button toggle.
 */
type ChipProps = {
  selected?: boolean;
  href?: string;
  onClick?: () => void;
  onRemove?: () => void;
  className?: string;
  children: ReactNode;
};

export default function Chip({
  selected = false,
  href,
  onClick,
  onRemove,
  className = "",
  children,
}: ChipProps) {
  const cls = `uichip${selected ? " is-selected" : ""}${className ? ` ${className}` : ""}`;
  const inner = (
    <>
      <span>{children}</span>
      {onRemove && (
        <span className="uichip__x" aria-hidden>
          <IconClose />
        </span>
      )}
    </>
  );
  if (onRemove) {
    return (
      <button type="button" className={cls} onClick={onRemove} aria-label={`Remove filter ${children}`}>
        {inner}
      </button>
    );
  }
  if (href) {
    return (
      <Link href={href} className={cls} aria-pressed={selected || undefined}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} onClick={onClick} aria-pressed={selected}>
      {inner}
    </button>
  );
}
