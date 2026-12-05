import type { ReactNode } from "react";

/**
 * Phase B Badge: caption-size pill. Tones map to the design
 * system's fixed status roles — `discount` is the deal-red
 * square-cornered marker from the Marketplace mockup; the soft
 * tones pair a tint background with its dark text colour.
 */
type BadgeProps = {
  tone?: "discount" | "primary" | "success" | "warning" | "danger" | "neutral";
  className?: string;
  children: ReactNode;
};

export default function Badge({ tone = "neutral", className = "", children }: BadgeProps) {
  return (
    <span className={`uibadge uibadge--${tone}${className ? ` ${className}` : ""}`}>{children}</span>
  );
}
