import type { ReactNode } from "react";

/**
 * Phase B Card shell: the marketplace surface (card background,
 * warm hairline, card radius + shadow) for panels that are not
 * product cards — the trust row, the finder wrap, empty states.
 */
export default function Card({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={`uicard${className ? ` ${className}` : ""}`}>{children}</div>;
}
