"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiCall, ApiError, formatMoney, type MyOrder } from "@/lib/api";
import { useShop } from "@/lib/store";

/** My Orders list: the previous build's fetch (/me/orders with
 *  the session token), rows as panels — Phase B (Group 4) skin:
 *  marketplace page head, card panels, token status pill. */

function statusTone(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("deliver") || s.includes("complete")) return "mk-status--success";
  if (s.includes("cancel") || s.includes("refund") || s.includes("fail")) return "mk-status--danger";
  return "mk-status--progress";
}
export default function MyOrdersPage() {
  const { user, ready, expireSession, openAuth } = useShop();
  const router = useRouter();
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [currency, setCurrency] = useState("PKR");
  const [error, setError] = useState("");

  // No valid session: home with the sign-in POPUP open,
  // remembering this page (see app/account/page.tsx).
  useEffect(() => {
    if (ready && !user) {
      openAuth("login", "/account/orders");
      router.replace("/");
    }
  }, [ready, user, openAuth, router]);

  useEffect(() => {
    apiCall<{ currency: string }>("GET", "/api/storefront/config")
      .then((config) => setCurrency(config.currency || "PKR"))
      .catch(() => {});
    if (!user) return;
    apiCall<MyOrder[]>("GET", "/api/storefront/me/orders", undefined, user.token)
      .then(setOrders)
      .catch((err) => {
        // Session died after restore → sign-out path (the
        // redirect above fires); other failures keep the error.
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          expireSession();
        } else {
          setError("Could not load your orders.");
        }
      });
  }, [user, expireSession]);

  if (!ready) return <p className="wrap py-16 text-center text-muted">Loading…</p>;
  if (!user) return <p className="wrap py-16 text-center text-muted">Opening sign in…</p>;

  return (
    <div className="wrap mk-scope max-w-4xl pb-14 md:pb-20">
      <div className="mk-phead">
        <p className="mk-phead__eyebrow">Account</p>
        <h1 className="mk-phead__title">My Orders</h1>
      </div>
      {error && <p className="mt-5 text-sm text-danger" role="alert">{error}</p>}
      {orders === null && !error && <p className="mt-6 text-muted">Loading your orders…</p>}
      {orders !== null && orders.length === 0 && (
        <div className="panel panel--pad mt-8 text-center">
          <p className="font-semibold text-cream">You have not placed any orders yet.</p>
          <Link href="/shop" className="btn btn--primary btn--sm mt-5">Start Shopping</Link>
        </div>
      )}
      {orders !== null && orders.length > 0 && (
        <ul className="mt-8 space-y-4">
          {orders.map((order) => (
            <li key={order._id}>
              <Link
                href={`/account/orders/${order._id}`}
                className="panel flex flex-wrap items-center justify-between gap-3 px-6 py-5 transition hover:border-primary/50"
              >
                <span>
                  <span className="block font-display text-lg font-medium text-cream">{order.orderNumber}</span>
                  <span className="text-sm text-muted">
                    {new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
                    {" · "}{order.items.reduce((sum, item) => sum + item.quantity, 0)} item(s)
                  </span>
                </span>
                <span className="flex items-center gap-3.5">
                  <span className={`mk-status ${statusTone(order.status)}`}>
                    {order.status}
                  </span>
                  <span className="font-display text-lg font-semibold text-cream">{formatMoney(order.total, currency)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
