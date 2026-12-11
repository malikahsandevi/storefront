"use client";

import { useEffect, useState } from "react";
import { formatMoney } from "@/lib/api";
import { subscribeCurrency } from "@/lib/currency";
import Badge from "./Badge";

/**
 * Phase B Price: the current price in the price type style
 * (tabular numerals), the struck compare-at price in muted,
 * and — when the saving is real — the discount Badge. All
 * formatting goes through the central formatter (lib/api).
 */
type PriceProps = {
  price: number;
  comparePrice?: number | null;
  currency: string;
  size?: "md" | "lg";
  prefix?: string;
  showBadge?: boolean;
  className?: string;
};

export default function Price({
  price,
  comparePrice,
  currency,
  size = "md",
  prefix,
  showBadge = false,
  className = "",
}: PriceProps) {
  // Re-render converted when the shopper switches display currency.
  const [, setCurrencyVersion] = useState(0);
  useEffect(
    () => subscribeCurrency(() => setCurrencyVersion((v) => v + 1)),
    [],
  );
  const hasCompare = comparePrice != null && comparePrice > price;
  const pct = hasCompare ? Math.round((1 - price / comparePrice) * 100) : null;
  return (
    <p className={`uiprice${size === "lg" ? " uiprice--lg" : ""}${className ? ` ${className}` : ""}`}>
      {prefix && <span className="uiprice__prefix">{prefix}</span>}
      {formatMoney(price, currency)}
      {hasCompare && <s>{formatMoney(comparePrice, currency)}</s>}
      {showBadge && pct !== null && <Badge tone="discount">−{pct}%</Badge>}
    </p>
  );
}
