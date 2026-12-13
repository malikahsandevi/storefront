"use client";

// Header currency switcher: visible only when the owner set
// display-currency rates in Settings → General. Prices render
// converted at those rates; checkout always charges the store
// currency (stated in the menu).

import { useEffect, useRef, useState } from "react";
import {
  getDisplayCurrency,
  setCurrencyConfig,
  setDisplayCurrency,
  subscribeCurrency,
  type ExchangeRate,
} from "@/lib/currency";

export default function CurrencySwitcher({
  baseCurrency,
  exchangeRates,
}: {
  baseCurrency: string;
  exchangeRates: ExchangeRate[];
}) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState(baseCurrency);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrencyConfig(baseCurrency, exchangeRates);
    setCurrent(getDisplayCurrency());
    return subscribeCurrency(() => setCurrent(getDisplayCurrency()));
  }, [baseCurrency, exchangeRates]);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!exchangeRates || exchangeRates.length === 0) return null;

  const options = [baseCurrency, ...exchangeRates.map((entry) => entry.code)];

  return (
    <div ref={rootRef} className="relative cur-switch">
      <button
        type="button"
        className="hdr__icon"
        aria-label="Display currency"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        style={{ width: "auto", padding: "0 10px", fontSize: 13, fontWeight: 600 }}
      >
        {current}
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-50 mt-2 min-w-[190px] rounded-2xl border border-line bg-surface p-2 shadow-xl"
          role="menu"
        >
          {options.map((code) => (
            <button
              key={code}
              type="button"
              role="menuitem"
              onClick={() => {
                setDisplayCurrency(code);
                setOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition hover:bg-primary-soft ${
                code === current ? "font-semibold text-primary" : "text-cream"
              }`}
            >
              {code}
              {code === baseCurrency && (
                <span className="text-[11px] text-muted">store currency</span>
              )}
            </button>
          ))}
          <p className="px-3 pb-1 pt-2 text-[11px] leading-snug text-muted">
            Prices shown converted. Orders are charged in {baseCurrency}.
          </p>
        </div>
      )}
    </div>
  );
}
