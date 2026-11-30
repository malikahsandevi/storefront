"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiCall, ApiError, formatMoney, type MyOrder } from "@/lib/api";
import { useShop } from "@/lib/store";
import PayNowButton from "@/components/PayNowButton";

/** One order, in full: the previous build's fetch and fields,
 *  vault panels with the status as a solid accent pill. */
export default function MyOrderDetailPage() {
  const { user, ready, expireSession, openAuth } = useShop();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<MyOrder | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [error, setError] = useState("");

  // No valid session: home with the sign-in POPUP open,
  // remembering this order's page (see app/account/page.tsx).
  useEffect(() => {
    if (ready && !user) {
      openAuth("login", params?.id ? `/account/orders/${params.id}` : "/account/orders");
      router.replace("/");
    }
  }, [ready, user, openAuth, router, params]);

  useEffect(() => {
    apiCall<{ currency: string }>("GET", "/api/storefront/config")
      .then((config) => setCurrency(config.currency || "USD"))
      .catch(() => {});
    if (!user || !params?.id) return;
    apiCall<MyOrder>("GET", `/api/storefront/me/orders/${params.id}`, undefined, user.token)
      .then(setOrder)
      .catch((err) => {
        // Session died after restore → sign-out path, not the
        // not-found state; a live session's 404 keeps that state.
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          expireSession();
        } else {
          setError("This order could not be found.");
        }
      });
  }, [user, params, expireSession]);

  if (!ready) return <p className="wrap py-16 text-center text-muted">Loading…</p>;
  if (!user) return <p className="wrap py-16 text-center text-muted">Opening sign in…</p>;
  if (error) {
    return (
      <div className="wrap py-16 text-center">
        <h1 className="font-display text-2xl font-medium text-cream">Order not found</h1>
        <p className="mt-2 text-muted">{error}</p>
        <Link href="/account/orders" className="btn btn--primary btn--sm mt-6">
          Back to My Orders
        </Link>
      </div>
    );
  }
  if (!order) return <p className="wrap py-16 text-center text-muted">Loading order…</p>;

  return (
    <div className="wrap max-w-3xl py-12 md:py-16">
      <Link href="/account/orders" className="vlink">← My Orders</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="h1-page">{order.orderNumber}</h1>
        <span className="rounded-full bg-primary px-3.5 py-1.5 font-display text-xs font-semibold uppercase tracking-wide text-white">
          {order.status}
        </span>
      </div>
      <p className="mt-3 text-sm text-muted">
        Placed {new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
      </p>

      <section className="panel panel--pad mt-8">
        <h2 className="font-display text-xl font-medium text-cream">Items</h2>
        <ul className="mt-4 space-y-3.5">
          {order.items.map((item, i) => (
            <li key={i} className="flex items-center gap-3.5 text-sm">
              {item.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.image} alt="" loading="lazy" className="h-14 w-14 rounded-xl object-cover" />
              )}
              <span className="flex-1 text-muted">{item.name}{item.variant ? <span className="block text-xs text-muted-2">{item.variant}</span> : null} <span className="text-muted-2">× {item.quantity}</span></span>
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
      </section>

      {order.canPayOnline && (
        <section className="panel panel--pad mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            This order is placed but <span className="font-semibold text-cream">not yet paid</span> — complete the payment to finish it.
          </p>
          <PayNowButton orderId={order._id} token={user.token} />
        </section>
      )}

      {order.shippingAddress && (
        <section className="panel panel--pad mt-5">
          <h2 className="font-display text-xl font-medium text-cream">Delivery Address</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {order.shippingAddress.street}, {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
            {order.shippingAddress.zipCode}, {order.shippingAddress.country}
          </p>
          {(order.shipment.trackingNumber || order.shipment.shippedAt) && (
            <div className="mt-4 border-t border-line pt-4 text-sm">
              <p className="font-semibold text-cream">Shipment</p>
              {order.shipment.courierName && <p className="mt-1.5 text-muted">Courier: {order.shipment.courierName}</p>}
              {order.shipment.trackingNumber && <p className="text-muted">Tracking number: {order.shipment.trackingNumber}</p>}
              {order.shipment.trackingUrl && (
                <a href={order.shipment.trackingUrl} target="_blank" rel="noopener noreferrer" className="vlink mt-2">
                  Track with the courier →
                </a>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
