"use client";

import { useEffect, useState } from "react";
import { ApiError, apiCall, formatMoney, type GuestTrackedOrder, type TrackedOrder } from "@/lib/api";
import { useShop } from "@/lib/store";
import PayNowButton from "@/components/PayNowButton";

/** Order tracking (Phase A: guest tracking added on the owner's
 *  decision, reversing the 2026-11-26 login-only rule). A signed-in
 *  customer keeps the original flow: only the order number is
 *  typed, the email comes from the account, and the backend checks
 *  the order belongs to the caller. A guest instead proves the
 *  order is theirs with the order number plus the email OR phone
 *  the order was placed with (POST /api/storefront/track-guest);
 *  the answer is the minimised public view — timeline, items,
 *  totals, courier — with the phone masked, and a wrong detail
 *  answers exactly like a nonexistent order. */
export default function TrackOrderPage() {
  const { user, ready, openAuth } = useShop();
  const [orderNumber, setOrderNumber] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [currency, setCurrency] = useState("PKR");

  // Guest form state (only used while signed out).
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestOrder, setGuestOrder] = useState<GuestTrackedOrder | null>(null);
  const [guestError, setGuestError] = useState("");

  useEffect(() => {
    apiCall<{ currency: string }>("GET", "/api/storefront/config")
      .then((config) => setCurrency(config.currency || "PKR"))
      .catch(() => {});
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setBusy(true);
    setError("");
    setOrder(null);
    try {
      const result = await apiCall<TrackedOrder>(
        "POST", "/api/storefront/track",
        { orderNumber: orderNumber.trim() },
        user.token,
      );
      setOrder(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not find that order.");
    } finally {
      setBusy(false);
    }
  };

  const submitGuest = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = guestEmail.trim();
    const phone = guestPhone.trim();
    setGuestError("");
    setGuestOrder(null);
    if (!email && !phone) {
      setGuestError("Enter the email or the phone number you ordered with.");
      return;
    }
    setBusy(true);
    try {
      const result = await apiCall<GuestTrackedOrder>("POST", "/api/storefront/track-guest", {
        orderNumber: orderNumber.trim(),
        ...(email ? { email } : {}),
        ...(phone ? { phone } : {}),
      });
      setGuestOrder(result);
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setGuestError("Too many attempts — please wait a few minutes and try again.");
      } else {
        // The 404 message is the backend's own generic line
        // ("No order matches those details.") — shown verbatim so a
        // wrong detail reads exactly like a nonexistent order.
        setGuestError(err instanceof Error ? err.message : "Could not find that order.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wrap max-w-3xl py-12 md:py-16">
      <p className="kicker">
        <span className="kicker__idx">Orders</span>
        <span>Track your order</span>
        <span className="kicker__bar" aria-hidden />
      </p>
      <h1 className="h1-page mt-4">Track Your Order</h1>
      <p className="lead mt-4">
        {user
          ? "Enter the order number from your confirmation — tracking runs on your account, so the email you ordered with comes from it automatically."
          : "Enter the order number from your confirmation together with the email or phone you ordered with. No account needed."}
      </p>

      {!ready ? (
        <div className="panel panel--pad mt-9">
          <p className="text-sm text-muted">Loading…</p>
        </div>
      ) : !user ? (
        <>
          <form onSubmit={submitGuest} className="panel panel--pad mt-9 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="to-number" className="flabel">Order number *</label>
              <input id="to-number" required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="ORD-260124-1234" className="input" />
            </div>
            <div>
              <label htmlFor="to-guest-email" className="flabel">Email you ordered with</label>
              <input id="to-guest-email" type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} placeholder="you@example.com" className="input" />
            </div>
            <div>
              <label htmlFor="to-guest-phone" className="flabel">or Phone you ordered with</label>
              <input id="to-guest-phone" type="tel" value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} placeholder="+92 300 0000000" className="input" />
            </div>
            <button type="submit" disabled={busy} className="btn btn--primary w-fit disabled:opacity-60 sm:col-span-2">
              {busy ? "Looking up…" : "Track Order"}
            </button>
          </form>
          <p className="mt-4 text-sm text-muted">
            Ordered with an account?{" "}
            <button type="button" className="vlink" onClick={() => openAuth("login")}>
              Sign in
            </button>{" "}
            to track with your account email instead.
          </p>
          {guestError && <p className="mt-4 text-sm text-primary" role="alert">{guestError}</p>}

          {guestOrder && (
            <section className="panel panel--pad mt-6" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-medium text-cream">{guestOrder.orderNumber}</h2>
                <span className="rounded-full bg-primary px-3.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-white">
                  {guestOrder.status}
                </span>
              </div>
              {(guestOrder.city || guestOrder.phoneMasked) && (
                <p className="mt-2 text-sm text-muted">
                  {[guestOrder.city ? `Delivering to ${guestOrder.city}` : "", guestOrder.phoneMasked].filter(Boolean).join(" · ")}
                </p>
              )}

              {guestOrder.timeline.length > 0 && (
                <ol className="mt-5 space-y-2.5 border-t border-line pt-5 text-sm">
                  {guestOrder.timeline.map((step, i) => (
                    <li key={i} className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-medium capitalize text-cream">{step.status}</span>
                      <span className="text-muted-2">
                        {step.at ? new Date(step.at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : ""}
                      </span>
                    </li>
                  ))}
                </ol>
              )}

              <ul className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
                {guestOrder.items.map((item, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span className="text-muted">{item.name} <span className="text-muted-2">× {item.quantity}</span></span>
                  </li>
                ))}
              </ul>
              <dl className="ledger mt-5">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{formatMoney(guestOrder.subtotal, currency)}</dd>
                </div>
                {guestOrder.discount > 0 && (
                  <div>
                    <dt>Discount</dt>
                    <dd className="text-emerald-400">−{formatMoney(guestOrder.discount, currency)}</dd>
                  </div>
                )}
                <div>
                  <dt>Shipping</dt>
                  <dd>{guestOrder.shippingCost === 0 ? "Free" : formatMoney(guestOrder.shippingCost, currency)}</dd>
                </div>
                <div>
                  <dt>Payment</dt>
                  <dd>{guestOrder.paymentMethod} — {guestOrder.paymentStatus}</dd>
                </div>
                <div className="total">
                  <dt>Total</dt>
                  <dd>{formatMoney(guestOrder.total, currency)}</dd>
                </div>
              </dl>

              {(guestOrder.shippingCarrier || guestOrder.trackingNumber) && (
                <div className="mt-6 rounded-2xl border border-line bg-ink-2 p-5 text-sm">
                  <p className="font-semibold text-cream">Shipment</p>
                  {guestOrder.shippingCarrier && <p className="mt-1.5 text-muted">Courier: {guestOrder.shippingCarrier}</p>}
                  {guestOrder.trackingNumber && <p className="text-muted">Tracking number: {guestOrder.trackingNumber}</p>}
                  {guestOrder.trackingUrl && (
                    <a href={guestOrder.trackingUrl} target="_blank" rel="noopener noreferrer" className="vlink mt-2.5">
                      Track with the courier →
                    </a>
                  )}
                </div>
              )}
            </section>
          )}
        </>
      ) : (
        <>
          <form onSubmit={submit} className="panel panel--pad mt-9 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="to-number" className="flabel">Order number *</label>
              <input id="to-number" required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="ORD-260124-1234" className="input" />
            </div>
            <div>
              <label htmlFor="to-email" className="flabel">Email</label>
              <input id="to-email" value={user.email} readOnly aria-readonly="true" title="From your account" className="input opacity-70" />
            </div>
            <button type="submit" disabled={busy} className="btn btn--primary w-fit disabled:opacity-60 sm:col-span-2">
              {busy ? "Looking up…" : "Track Order"}
            </button>
          </form>
          {error && <p className="mt-4 text-sm text-primary" role="alert">{error}</p>}

          {order && (
            <section className="panel panel--pad mt-6" aria-live="polite">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl font-medium text-cream">{order.orderNumber}</h2>
                <span className="rounded-full bg-primary px-3.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-white">
                  {order.status}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">
                Placed {new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                {order.city ? ` · Delivering to ${order.city}${order.country ? `, ${order.country}` : ""}` : ""}
              </p>

              <ul className="mt-5 space-y-2 border-t border-line pt-5 text-sm">
                {order.items.map((item, i) => (
                  <li key={i} className="flex justify-between gap-3">
                    <span className="text-muted">{item.name}{item.variant ? <span className="block text-xs text-muted-2">{item.variant}</span> : null} <span className="text-muted-2">× {item.quantity}</span></span>
                    <span className="font-medium text-cream">{formatMoney(item.price * item.quantity, currency)}</span>
                  </li>
                ))}
              </ul>
              <dl className="ledger mt-5">
                <div>
                  <dt>Subtotal</dt>
                  <dd>{formatMoney(order.subtotal, currency)}</dd>
                </div>
                {order.discount > 0 && (
                  <div>
                    <dt>Discount</dt>
                    <dd className="text-emerald-400">−{formatMoney(order.discount, currency)}</dd>
                  </div>
                )}
                <div>
                  <dt>Shipping</dt>
                  <dd>{order.shippingCost === 0 ? "Free" : formatMoney(order.shippingCost, currency)}</dd>
                </div>
                {order.shippingMethodName && (
                  <div>
                    <dt>Delivery</dt>
                    <dd>{order.shippingMethodName}{order.deliveryOptionName ? ` · ${order.deliveryOptionName}` : ""}</dd>
                  </div>
                )}
                <div>
                  <dt>Payment</dt>
                  <dd>{order.paymentMethod} — {order.paymentStatus}</dd>
                </div>
                <div className="total">
                  <dt>Total</dt>
                  <dd>{formatMoney(order.total, currency)}</dd>
                </div>
              </dl>

              {order.canPayOnline && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-ink-2 p-5">
                  <p className="text-sm text-muted">
                    This order is placed but <span className="font-semibold text-cream">not yet paid</span>.
                  </p>
                  <PayNowButton orderId={order._id} token={user.token} paymentMethod={order.paymentMethod} />
                </div>
              )}

              {(order.shipment.trackingNumber || order.shipment.shippedAt) && (
                <div className="mt-6 rounded-2xl border border-line bg-ink-2 p-5 text-sm">
                  <p className="font-semibold text-cream">Shipment</p>
                  {order.shipment.courierName && <p className="mt-1.5 text-muted">Courier: {order.shipment.courierName}</p>}
                  {order.shipment.trackingNumber && <p className="text-muted">Tracking number: {order.shipment.trackingNumber}</p>}
                  {order.shipment.shippedAt && (
                    <p className="text-muted">Shipped {new Date(order.shipment.shippedAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</p>
                  )}
                  {order.shipment.deliveredAt && (
                    <p className="text-muted">Delivered {new Date(order.shipment.deliveredAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</p>
                  )}
                  {order.shipment.trackingUrl && (
                    <a href={order.shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="vlink mt-2.5">
                      Track with the courier →
                    </a>
                  )}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
