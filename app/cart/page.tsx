"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiCall, formatMoney, type ShippingOptionSet, type StoreConfig } from "@/lib/api";
import { useShop } from "@/lib/store";
import { IconBag, IconCheck } from "@/components/icons";
import Offers from "@/components/Offers";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

/**
 * The cart page (Phase B Marketplace skin): a back link and
 * display title, the free-shipping progress note above the list
 * (shown only when the store has configured a method with a
 * free-shipping threshold), item rows as marketplace cards with
 * the shared stepper, and the "Your Cart Worth" panel — the
 * carted items' own price calculation (quantity × unit price
 * per line) and the total. Coupon ENTRY stays at checkout only;
 * the public offers are listed here with an Apply that carries the
 * code to checkout. Shipping is likewise computed at checkout.
 * All state and wiring are the previous page's, unchanged.
 */
export default function CartPage() {
  const { cart, updateQty, removeLine, cartSubtotal } = useShop();
  const [currency, setCurrency] = useState("PKR");
  const [paymentNames, setPaymentNames] = useState<string[]>([]);
  const [shipping, setShipping] = useState<ShippingOptionSet | null>(null);

  useEffect(() => {
    apiCall<StoreConfig>("GET", "/api/storefront/config")
      .then((config) => {
        setCurrency(config.currency || "PKR");
        setPaymentNames((config.paymentMethods || []).map((m) => m.name).filter(Boolean));
      })
      .catch(() => {});
    apiCall<ShippingOptionSet>("GET", "/api/storefront/shipping-options")
      .then(setShipping)
      .catch(() => {});
  }, []);

  const freeMethod = shipping?.methods.find((m) => m.freeAbove && m.freeAbove > 0);
  const freeRemaining = freeMethod ? Math.max(0, (freeMethod.freeAbove || 0) - cartSubtotal) : 0;
  const freePct = freeMethod ? Math.min(100, (cartSubtotal / (freeMethod.freeAbove || 1)) * 100) : 0;

  if (cart.length === 0) {
    return (
      <div className="wrap pb-16">
        <div className="mk-phead">
          <h1 className="mk-phead__title">Your Cart</h1>
        </div>
        <div className="mt-8">
          <EmptyState
            icon={<IconBag />}
            title="Your cart is empty"
            text="Add a product and it will show up here."
            action={
              <Button href="/shop" size="lg">
                Start Shopping
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="wrap pb-14 md:pb-20">
      <div className="mk-phead">
        <nav className="mk-crumb" aria-label="Back">
          <Link href="/shop">← Back to shop</Link>
        </nav>
        <h1 className="mk-phead__title mt-3">Your Cart</h1>
      </div>

      {freeMethod && (
        <div className="uicard mt-7 px-5 py-4" role="status" data-reveal>
          <p className="text-sm text-muted">
            {freeRemaining > 0 ? (
              <>
                You are <strong className="text-cream">{formatMoney(freeRemaining, currency)}</strong>{" "}
                away from free shipping with {freeMethod.name}.
              </>
            ) : (
              <>
                Your order qualifies for <strong className="text-cream">free shipping</strong> with{" "}
                {freeMethod.name}.
              </>
            )}
          </p>
          <div className="mk-progress mt-3">
            <span style={{ transform: `scaleX(${freePct / 100})`, transformOrigin: "left" }} />
          </div>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px] lg:items-start lg:gap-8">
        <ul className="mk-lines" data-reveal>
          {cart.map((line) => (
            <li key={`${line.productId}-${line.variant || ""}`} className="uicard mk-line">
              <Link href={`/product/${line.slug}`} className="mk-line__media">
                {line.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={line.image} alt={line.name} loading="lazy" />
                ) : (
                  <span className="mk-line__initial" aria-hidden>
                    {line.name.charAt(0)}
                  </span>
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <Link href={`/product/${line.slug}`} className="mk-line__name">
                    {line.name}
                  </Link>
                  <span className="mk-line__total">
                    {formatMoney(line.price * line.quantity, currency)}
                  </span>
                </div>
                {line.variant && <p className="mk-line__meta mt-0.5">{line.variant}</p>}
                <p className="mk-line__meta mt-0.5">{formatMoney(line.price, currency)} each</p>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <div className="stepper mk-stepper">
                    <button type="button" aria-label="Decrease quantity" onClick={() => updateQty(line.productId, line.variant, line.quantity - 1)}>
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button type="button" aria-label="Increase quantity" onClick={() => updateQty(line.productId, line.variant, line.quantity + 1)}>
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeLine(line.productId, line.variant)}
                    className="mk-removelink"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="uicard mk-formcard lg:sticky lg:top-[120px]" data-reveal>
          <h2 className="mk-ptitle2">Your Cart Worth</h2>
          <div className="mk-worth">
            {cart.map((line) => (
              <div key={`${line.productId}-${line.variant || ""}`} className="mk-worth__row">
                <div className="min-w-0">
                  <p className="mk-worth__name">{line.name}</p>
                  <p className="mk-worth__qty">
                    {line.quantity} × {formatMoney(line.price, currency)}
                  </p>
                </div>
                <span className="mk-worth__amt">
                  {formatMoney(line.price * line.quantity, currency)}
                </span>
              </div>
            ))}
            <div className="mk-worth__total">
              <span>Total</span>
              <span>{formatMoney(cartSubtotal, currency)}</span>
            </div>
          </div>
          <Button href="/checkout" size="lg" className="mt-6 w-full">
            Proceed to Checkout
          </Button>
          <ul className="ticks mt-6">
            <li>
              <IconCheck /> Order tracking on every purchase
            </li>
            <li>
              <IconCheck /> Transparent pricing, confirmed at checkout
            </li>
          </ul>
          <Offers />
          {paymentNames.length > 0 && (
            <p className="mt-5 text-xs text-muted-2">Pay with {paymentNames.join(" · ")}</p>
          )}
          <Link href="/shop" className="mt-4 block text-center text-sm text-muted transition hover:text-cream">
            Continue shopping
          </Link>
        </aside>
      </div>
    </div>
  );
}
