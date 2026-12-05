"use client";

// Available offers (coupon distribution setup): the coupons the shop
// flagged "Show on storefront", plus — for a signed-in customer —
// their granted welcome coupon. Apply hands the code to the
// checkout's coupon field: directly on the checkout page, and from
// the cart page / drawer via sessionStorage + navigation, so the
// redemption itself always flows through the existing coupon engine
// (quote + order), never a second path.
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiCall, formatMoney, type StoreOffer } from "@/lib/api";
import { useShop } from "@/lib/store";

export const APPLIED_COUPON_KEY = "sf-applied-coupon";

export function stashAppliedCoupon(code: string) {
  try {
    sessionStorage.setItem(APPLIED_COUPON_KEY, code);
  } catch {
    /* storage unavailable — the code is still shown to copy */
  }
}

export default function Offers({
  compact = false,
  onApply,
}: {
  compact?: boolean;
  onApply?: (code: string) => void;
}) {
  const { user } = useShop();
  const router = useRouter();
  const [offers, setOffers] = useState<StoreOffer[]>([]);
  const [currency, setCurrency] = useState("PKR");
  const [appliedCode, setAppliedCode] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const path = user ? "/api/storefront/me/offers" : "/api/storefront/offers";
    apiCall<{ offers: StoreOffer[] }>("GET", path, undefined, user?.token)
      .then((data) => {
        if (!cancelled) setOffers(data.offers || []);
      })
      .catch(() => {});
    apiCall<{ currency?: string }>("GET", "/api/storefront/config")
      .then((config) => {
        if (!cancelled && config.currency) setCurrency(config.currency);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  if (!offers.length) return null;

  const apply = (code: string) => {
    setAppliedCode(code);
    if (onApply) {
      onApply(code);
      return;
    }
    stashAppliedCoupon(code);
    router.push("/checkout");
  };

  const discountText = (offer: StoreOffer) =>
    offer.discountType === "free_shipping"
      ? "Free shipping"
      : offer.discountType === "percentage"
        ? `${offer.discountValue}% off`
        : `${formatMoney(offer.discountValue, currency)} off`;

  // The offer's conditions, stated honestly from the served data:
  // the minimum order amount and the first-order restriction.
  const conditionText = (offer: StoreOffer) => {
    const min = offer.minOrderAmount ?? offer.minPurchaseAmount ?? 0;
    const parts: string[] = [];
    if (offer.description) parts.push(offer.description);
    if (min > 0) parts.push(`On orders over ${formatMoney(min, currency)}`);
    if (offer.firstOrderOnly) parts.push("First order only");
    return parts.join(" · ");
  };

  return (
    <div className={compact ? "mt-4" : "mt-6"} data-offers>
      <h3 className="font-display text-[15px] font-semibold text-cream">Available offers</h3>
      <ul className="mt-2.5 space-y-2">
        {offers.map((offer) => (
          <li
            key={offer.code}
            className="flex items-center justify-between gap-3 rounded-xl border border-warmline bg-soft px-3 py-2.5"
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-dashed border-primary/60 bg-card px-2 py-0.5 font-mono text-xs font-bold tracking-wide text-primary-dark">
                  {offer.code}
                </span>
                {offer.welcome && (
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-accent-dark">
                    Welcome gift
                  </span>
                )}
                <span className="text-sm font-semibold text-cream">{discountText(offer)}</span>
              </p>
              {conditionText(offer) && (
                <p className="mt-1 truncate text-xs text-muted">{conditionText(offer)}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => apply(offer.code)}
              disabled={appliedCode === offer.code}
              className="shrink-0 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-primary-dark disabled:cursor-default disabled:opacity-60"
            >
              {appliedCode === offer.code ? "Applied" : "Apply"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
