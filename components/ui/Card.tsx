import type { HTMLAttributes, ReactNode } from "react";

/**
 * Phase B Card shell: the marketplace surface (card background,
 * warm hairline, card radius + shadow) for panels that are not
 * product cards — the trust row, the finder wrap, empty states.
 * Extra div attributes (data-reveal, aria-*, …) pass through.
 */
export default function Card({
  className = "",
  children,
  ...rest
}: {
  className?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`uicard${className ? ` ${className}` : ""}`} {...rest}>
      {children}
    </div>
  );
}
