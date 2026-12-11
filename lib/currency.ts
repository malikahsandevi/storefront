// Display-currency conversion (storefront). The owner sets rates
// in Settings → General (1 unit of store currency = rate units of
// the display currency). Shoppers may VIEW prices converted;
// orders always charge in the store currency. Selection persists
// in localStorage; formatMoney (lib/api) consults this module.

export interface ExchangeRate {
  code: string;
  rate: number;
}

let baseCurrency = "PKR";
let rates: ExchangeRate[] = [];
let displayCurrency = "";
const listeners = new Set<() => void>();

const STORAGE_KEY = "sf_display_currency";

function notify() {
  for (const listener of listeners) listener();
}

export function subscribeCurrency(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setCurrencyConfig(base: string, exchangeRates: ExchangeRate[]) {
  baseCurrency = (base || "PKR").toUpperCase();
  rates = (exchangeRates || []).filter(
    (entry) => entry.code && Number(entry.rate) > 0,
  );
  if (typeof window !== "undefined" && !displayCurrency) {
    const stored = window.localStorage.getItem(STORAGE_KEY) || "";
    if (rates.some((entry) => entry.code === stored)) {
      displayCurrency = stored;
    }
  }
  if (
    displayCurrency &&
    displayCurrency !== baseCurrency &&
    !rates.some((entry) => entry.code === displayCurrency)
  ) {
    displayCurrency = "";
  }
  notify();
}

export function getDisplayCurrency(): string {
  return displayCurrency || baseCurrency;
}

export function getBaseCurrency(): string {
  return baseCurrency;
}

export function getExchangeRates(): ExchangeRate[] {
  return rates;
}

export function setDisplayCurrency(code: string) {
  displayCurrency = code === baseCurrency ? "" : code;
  if (typeof window !== "undefined") {
    if (displayCurrency) window.localStorage.setItem(STORAGE_KEY, displayCurrency);
    else window.localStorage.removeItem(STORAGE_KEY);
  }
  notify();
}

/** Convert an amount in the store currency for display. Returns
 *  the amount and currency code formatMoney should render. */
export function convertForDisplay(
  amount: number,
  currency: string,
): { amount: number; currency: string } {
  const code = (currency || baseCurrency).toUpperCase();
  if (!displayCurrency || displayCurrency === code || code !== baseCurrency) {
    return { amount, currency: code };
  }
  const entry = rates.find((rate) => rate.code === displayCurrency);
  if (!entry) return { amount, currency: code };
  return { amount: amount * entry.rate, currency: displayCurrency };
}
