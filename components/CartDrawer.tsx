"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { apiCall, formatMoney, type ShippingOptionSet, type StoreConfig } from "@/lib/api";
import { useShop } from "@/lib/store";
import { useScrollLock } from "@/lib/useScrollLock";
import { IconArrow, IconBox, IconCheck, IconClose } from "./icons";
import Offers, { stashAppliedCoupon } from "./Offers";
import Button from "./ui/Button";

/**
 * The cart pop-up, in the reference store's behaviour: adding a
 * product slides the cart in from the right instead of leaving the
 * shopper on the grid. It is a VIEW over the same shop state
 * (lib/store) — quantities, removal, subtotal and checkout all run
 * through the existing wiring; the /cart page remains the full
 * version. A small UI context carries only the open/closed flag.
 */
const CartUIContext = createContext<{ open: boolean; closing: boolean; setOpen: (v: boolean) => void }>({
  open: false,
  closing: false,
  setOpen: () => {},
});

export const useCartUI = () => useContext(CartUIContext);

export function CartUIProvider({ children }: { children: ReactNode }) {
  const [open, setOpenState] = useState(false);
  const [closing, setClosing] = useState(false);
  const setOpen = useCallback((v: boolean) => {
    if (v) { setClosing(false); setOpenState(true); return; }
    setClosing(true);
    setTimeout(() => { setOpenState(false); setClosing(false); }, 440);
  }, []);
  return <CartUIContext.Provider value={{ open, closing, setOpen }}>{children}</CartUIContext.Provider>;
}

export default function CartDrawer() {
  const { open, closing, setOpen } = useCartUI();
  const router = useRouter();
  const { cart, updateQty, removeLine, cartSubtotal, cartCount, stockNotice, dismissStockNotice } = useShop();
  const [currency, setCurrency] = useState("PKR");
  const [paymentNames, setPaymentNames] = useState<string[]>([]);
  const [shipping, setShipping] = useState<ShippingOptionSet | null>(null);
  // The dual button's expanded side (hover/focus intent); null =
  // the divider rests in the centre with both zones at half width.
  const [dualSide, setDualSide] = useState<"left" | "right" | null>(null);
  // Lines mid-remove-animation: fade/slide out first, then the
  // real removal lands so the list never jumps without warning.
  const [removing, setRemoving] = useState<Set<string>>(new Set());
  const removeWithAnim = (key: string, productId: string, variant?: string) => {
    setRemoving((prev) => new Set(prev).add(key));
    setTimeout(() => {
      removeLine(productId, variant);
      setRemoving((prev) => { const next = new Set(prev); next.delete(key); return next; });
    }, 260);
  };

  useEffect(() => {
    if (!open) return;
    setDualSide(null);
    apiCall<StoreConfig>("GET", "/api/storefront/config")
      .then((config) => {
        setCurrency(config.currency || "PKR");
        setPaymentNames((config.paymentMethods || []).map((m) => m.name).filter(Boolean));
      })
      .catch(() => {});
    apiCall<ShippingOptionSet>("GET", "/api/storefront/shipping-options")
      .then(setShipping)
      .catch(() => {});
  }, [open ]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  // Scroll lock (shared popup rule) — the counted lock replaces
  // the drawer's old per-component overflow save/restore, which
  // could unlock the page while the sign-in modal was still open.
  useScrollLock(open);

  const freeShip = useMemo(() => {
    if (!shipping?.configured) return null;
    const method =
      shipping.methods.find((m) => m.id === shipping.defaultMethodId) || shipping.methods[0];
    if (!method?.freeAbove) return null;
    const remaining = Math.max(0, method.freeAbove - cartSubtotal);
    return { method, remaining, pct: Math.min(100, (cartSubtotal / method.freeAbove) * 100) };
  }, [shipping, cartSubtotal]);

  if (!open) return null;

  return (
    <div className={`drawer-root${closing ? " is-closing" : ""}`} role="dialog" aria-modal="true" aria-label="Cart">
      <button type="button" aria-label="Close cart" className="drawer__backdrop" onClick={() => setOpen(false)} />
      <aside className="drawer">
        <div className="drawer__head drawer__rise" style={{ "--i": 0 } as CSSProperties}>
          <h2 className="drawer__title">
            Your Cart{" "}
            <span className="text-base text-[var(--sf-muted)]">
              ({cartCount} {cartCount === 1 ? "item" : "items"})
            </span>
          </h2>
          <button type="button" className="hdr__icon" aria-label="Close cart" onClick={() => setOpen(false)}>
            <IconClose />
          </button>
        </div>

        {stockNotice && (
          <div className="drawer__rise border-b border-warmline bg-amber-500/10 px-[22px] py-3" style={{ "--i": 1 } as CSSProperties}>
            <p className="flex items-start justify-between gap-3 text-[13px] text-cream">
              <span>{stockNotice}</span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={dismissStockNotice}
                className="shrink-0 text-muted"
              >
                <IconClose />
              </button>
            </p>
          </div>
        )}

        {freeShip && cart.length > 0 && (
          <div className="drawer__rise border-b border-warmline px-[22px] py-4" style={{ "--i": 1 } as CSSProperties}>
            <p className="text-[13px] text-muted">
              {freeShip.remaining > 0 ? (
                <>
                  You are <strong className="text-cream">{formatMoney(freeShip.remaining, currency)}</strong>{" "}
                  away from free shipping with {freeShip.method.name}.
                </>
              ) : (
                <>You have unlocked free shipping with {freeShip.method.name}.</>
              )}
            </p>
            <div className="mk-progress mt-2.5" aria-hidden>
              <span style={{ width: `${freeShip.pct}%` }} />
            </div>
          </div>
        )}

        {cart.length === 0 ? (
          <div className="drawer__rise flex flex-1 flex-col items-center justify-center px-8 text-center" style={{ "--i": 1 } as CSSProperties}>
            <p className="font-display text-xl font-semibold text-cream">Your cart is empty.</p>
            <p className="mt-2 text-sm text-muted">Add a product and it will show up here.</p>
            <Button href="/shop" size="sm" className="mt-6" onClick={() => setOpen(false)}>
              Start Shopping
            </Button>
          </div>
        ) : (
          <>
            <ul className="drawer__items divide-y divide-warmline">
              {cart.map((line, index) => {
                const lineKey = `${line.productId}-${line.variant || ""}`;
                return (
                <li
                  key={lineKey}
                  className={`drawer__item flex gap-3.5 py-4${removing.has(lineKey) ? " is-removing" : ""}`}
                  style={{ "--i": index + 1 } as CSSProperties}
                >
                  <Link
                    href={`/product/${line.slug}`}
                    className="mk-dthumb h-20 w-20 shrink-0"
                    onClick={() => setOpen(false)}
                  >
                    {line.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={line.image} alt={line.name} loading="lazy" />
                    ) : (
                      <span className="mk-dinitial" aria-hidden>
                        {line.name.charAt(0)}
                      </span>
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={`/product/${line.slug}`}
                      className="truncate font-display font-semibold text-cream"
                      onClick={() => setOpen(false)}
                    >
                      {line.name}
                    </Link>
                    {line.variant && <p className="text-xs text-muted">{line.variant}</p>}
                    <p className="mt-0.5 text-[13px] text-muted">{formatMoney(line.price, currency)} each</p>
                    <div className="mt-auto flex items-center justify-between pt-1.5">
                      <div className="stepper mk-stepper">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() => updateQty(line.productId, line.variant, line.quantity - 1)}
                        >
                          −
                        </button>
                        <span key={line.quantity} className="drawer__qty min-w-6 text-sm">{line.quantity}</span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() => updateQty(line.productId, line.variant, line.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                      <span className="font-display font-semibold text-cream">
                        {formatMoney(line.price * line.quantity, currency)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeWithAnim(lineKey, line.productId, line.variant)}
                      className="mk-removelink mt-1 self-start"
                    >
                      Remove
                    </button>
                  </div>
                </li>
                );
              })}
            </ul>
            <div className="drawer__foot drawer__rise" style={{ "--i": 2 } as CSSProperties}>
              <div className="flex items-baseline justify-between">
                <span className="font-display text-lg text-cream">Subtotal</span>
                <span key={cartSubtotal} className="drawer__subtotal font-display text-xl font-semibold text-cream">
                  {formatMoney(cartSubtotal, currency)}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-muted-2">
                Shipping and discounts are calculated at checkout.
              </p>
              <Offers
                compact
                onApply={(code) => {
                  stashAppliedCoupon(code);
                  setOpen(false);
                  router.push("/checkout");
                }}
              />
              {/* Dual-action button (Ahsan, 2026-11-26): ONE
                  gradient pill, two actions — Proceed to Checkout
                  on the left, Shop More on the right (his later
                  order the same day replaced View Cart with Shop
                  More → /shop and removed the standalone Shop More
                  ghost button that used to sit below the pill) —
                  split by a centre divider with each zone's icon
                  hugging the divider. Hovering (or focusing) a
                  zone slides the divider away from it: that zone
                  expands to its full text while the other
                  compresses to its icon alone. Both zones stay
                  real links; on touch the pill rests centred and
                  each half taps its own action. */}
              <div
                className={`dualbtn mt-4${dualSide ? ` dualbtn--${dualSide}` : ""}`}
                onMouseLeave={() => setDualSide(null)}
              >
                <Link
                  href="/checkout"
                  className="dualbtn__zone dualbtn__zone--left"
                  onClick={() => setOpen(false)}
                  onMouseEnter={() => setDualSide("left")}
                  onFocus={() => setDualSide("left")}
                  onBlur={() => setDualSide(null)}
                >
                  <span className="dualbtn__label">Proceed to Checkout</span>
                  <IconArrow className="dualbtn__icon" />
                </Link>
                <span className="dualbtn__divider" aria-hidden />
                <Link
                  href="/shop"
                  className="dualbtn__zone dualbtn__zone--right"
                  onClick={() => setOpen(false)}
                  onMouseEnter={() => setDualSide("right")}
                  onFocus={() => setDualSide("right")}
                  onBlur={() => setDualSide(null)}
                >
                  <IconBox className="dualbtn__icon" />
                  <span className="dualbtn__label">Shop More</span>
                </Link>
              </div>
              <ul className="mt-4 space-y-1.5 text-[13px] text-muted">
                <li className="flex items-center gap-2">
                  <IconCheck className="h-4 w-4 text-primary" /> Order tracking on every purchase
                </li>
                <li className="flex items-center gap-2">
                  <IconCheck className="h-4 w-4 text-primary" /> Transparent pricing, confirmed at checkout
                </li>
              </ul>
              {paymentNames.length > 0 && (
                <p className="mt-3 text-xs text-muted-2">Pay with {paymentNames.join(" · ")}</p>
              )}
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
