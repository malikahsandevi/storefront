"use client";

// Payment Methods (2026-12-11 redesign): saved card references.
// The full card number is read ONLY in this browser to derive the
// brand and last 4 digits — the backend receives {brand, last4,
// expMonth, expYear, holderName} and nothing else, ever.

import { useEffect, useState } from "react";
import { apiCall, ApiError } from "@/lib/api";
import { useShop } from "@/lib/store";
import {
  AccountCard,
  CardHead,
  EmptyState,
  PillButton,
} from "@/components/account/ui";
import { IconCash, IconLock } from "@/components/icons";

interface SavedCard {
  _id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  holderName: string;
  isDefault: boolean;
}

const labelCls = "mb-1.5 block text-[13px] font-medium text-muted";

function detectBrand(digits: string): string {
  if (/^4/.test(digits)) return "Visa";
  if (/^(5[1-5]|2[2-7])/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "American Express";
  if (/^6(011|5)/.test(digits)) return "Discover";
  if (/^35/.test(digits)) return "JCB";
  if (/^62/.test(digits)) return "UnionPay";
  return "Card";
}

function luhnValid(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = Number(digits[i]);
    if (double) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    double = !double;
  }
  return digits.length >= 13 && sum % 10 === 0;
}

export default function PaymentMethodsPage() {
  const { user, expireSession } = useShop();
  const [cards, setCards] = useState<SavedCard[] | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  // Add-card form. cardNumber never leaves this component.
  const [holderName, setHolderName] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");

  useEffect(() => {
    if (!user) return;
    apiCall<{ cards: SavedCard[] }>("GET", "/api/storefront/me/cards", undefined, user.token)
      .then((data) => setCards(data.cards || []))
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          expireSession();
        } else {
          setError("Could not load your saved cards.");
          setCards([]);
        }
      });
  }, [user, expireSession]);

  const digits = cardNumber.replace(/\D/g, "");
  const brand = digits ? detectBrand(digits) : "";

  const formatNumber = (value: string) =>
    value
      .replace(/\D/g, "")
      .slice(0, 19)
      .replace(/(.{4})/g, "$1 ")
      .trim();

  const formatExpiry = (value: string) => {
    const clean = value.replace(/\D/g, "").slice(0, 4);
    return clean.length > 2 ? `${clean.slice(0, 2)}/${clean.slice(2)}` : clean;
  };

  const addCard = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!luhnValid(digits)) {
      setError("Enter a valid card number.");
      return;
    }
    const [mm, yy] = expiry.split("/");
    const expMonth = Number(mm);
    const expYear = 2000 + Number(yy);
    const now = new Date();
    if (
      !(expMonth >= 1 && expMonth <= 12) ||
      expYear < now.getFullYear() ||
      (expYear === now.getFullYear() && expMonth < now.getMonth() + 1)
    ) {
      setError("Enter a valid expiry date.");
      return;
    }
    if (!user) return;
    setBusy(true);
    try {
      // Only the brand + last 4 + expiry + holder name are sent.
      const res = await apiCall<{ cards: SavedCard[] }>(
        "POST",
        "/api/storefront/me/cards",
        {
          brand: detectBrand(digits),
          last4: digits.slice(-4),
          expMonth,
          expYear,
          holderName: holderName.trim(),
        },
        user.token,
      );
      setCards(res.cards || []);
      setCardNumber("");
      setExpiry("");
      setHolderName("");
      setMessage("Card saved.");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not save the card.");
    } finally {
      setBusy(false);
    }
  };

  const removeCard = async (id: string) => {
    if (!user) return;
    setBusy(true);
    setError("");
    try {
      const res = await apiCall<{ cards: SavedCard[] }>(
        "DELETE",
        `/api/storefront/me/cards/${id}`,
        undefined,
        user.token,
      );
      setCards(res.cards || []);
      setConfirmDelete(null);
      setMessage("Card removed.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove the card.");
    } finally {
      setBusy(false);
    }
  };

  const makeDefault = async (id: string) => {
    if (!user) return;
    setBusy(true);
    setError("");
    try {
      const res = await apiCall<{ cards: SavedCard[] }>(
        "PUT",
        `/api/storefront/me/cards/${id}/default`,
        {},
        user.token,
      );
      setCards(res.cards || []);
      setMessage("Default card updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the default card.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] font-bold leading-tight text-cream">
          Payment Methods
        </h1>
        <p className="mt-1 text-[15px] text-muted">Your saved payment methods</p>
      </div>

      <AccountCard>
        <CardHead
          icon={<IconCash />}
          title="Saved Cards"
          subtitle="Cards you have saved for faster checkout"
        />
        {error && (
          <p className="mt-5 text-sm text-danger" role="alert">{error}</p>
        )}
        {message && (
          <p className="mt-5 text-sm text-success" role="status">{message}</p>
        )}
        {cards === null && <p className="mt-6 text-muted">Loading your cards…</p>}
        {cards !== null && cards.length === 0 && (
          <EmptyState
            title="No saved cards yet."
            text="Add a card below — only its brand and last 4 digits are stored."
          />
        )}
        {cards !== null && cards.length > 0 && (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {cards.map((card) => (
              <article key={card._id} className="rounded-2xl border border-line p-5">
                <div className="flex items-center gap-4">
                  <span
                    className="flex h-[52px] w-[84px] flex-none flex-col justify-between rounded-xl p-2.5 text-white"
                    style={{
                      background:
                        "linear-gradient(135deg, var(--sf-primary-dark), var(--sf-primary) 65%, #0d9488 140%)",
                    }}
                    aria-hidden
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider">
                      {card.brand}
                    </span>
                    <span className="font-mono text-[12px] tracking-wider">
                      •••• {card.last4}
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-semibold text-cream">
                      {card.brand} •••• {card.last4}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">
                      {card.holderName ? `${card.holderName} · ` : ""}
                      Expires {String(card.expMonth).padStart(2, "0")}/{card.expYear}
                    </p>
                    {card.isDefault && <span className="acct-tier mt-2">Default</span>}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {!card.isDefault && (
                    <PillButton onClick={() => void makeDefault(card._id)} disabled={busy}>
                      Set as Default
                    </PillButton>
                  )}
                  {confirmDelete === card._id ? (
                    <>
                      <PillButton danger solid onClick={() => void removeCard(card._id)} disabled={busy}>
                        Confirm Delete
                      </PillButton>
                      <PillButton onClick={() => setConfirmDelete(null)}>Keep</PillButton>
                    </>
                  ) : (
                    <PillButton danger onClick={() => setConfirmDelete(card._id)} disabled={busy}>
                      Delete
                    </PillButton>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </AccountCard>

      <AccountCard>
        <CardHead
          icon={<IconLock />}
          title="Add a Card"
          subtitle="Save a card reference for faster checkout"
          tone="teal"
        />
        <form onSubmit={addCard} className="mt-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelCls} htmlFor="pm-number">Card Number</label>
              <input
                id="pm-number"
                value={cardNumber}
                onChange={(e) => setCardNumber(formatNumber(e.target.value))}
                className="input font-mono"
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="1234 5678 9012 3456"
                required
              />
              {brand && digits.length >= 4 && (
                <p className="mt-1.5 text-xs text-muted-2">
                  {brand} ending in {digits.slice(-4)}
                </p>
              )}
            </div>
            <div>
              <label className={labelCls} htmlFor="pm-holder">Name on Card</label>
              <input
                id="pm-holder"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                className="input"
                autoComplete="cc-name"
                placeholder="Your name"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="pm-expiry">Expiry (MM/YY)</label>
              <input
                id="pm-expiry"
                value={expiry}
                onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                className="input font-mono"
                inputMode="numeric"
                autoComplete="cc-exp"
                placeholder="MM/YY"
                required
              />
            </div>
          </div>
          <p className="mt-5 flex items-start gap-2 text-[13px] leading-relaxed text-muted">
            <IconLock className="mt-0.5 h-4 w-4 flex-none text-[#0d9488]" />
            Your full card number never leaves this browser. We store only the
            card brand, its last 4 digits and the expiry date — never the full
            number and never the security code.
          </p>
          <div className="mt-6 flex justify-end">
            <PillButton type="submit" solid disabled={busy}>
              {busy ? "Saving…" : "Save Card"}
            </PillButton>
          </div>
        </form>
      </AccountCard>
    </div>
  );
}
