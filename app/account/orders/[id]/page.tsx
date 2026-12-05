"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiCall, ApiError, formatMoney, type MyOrder, type MyReturn, type OrderReturnsInfo } from "@/lib/api";
import { useShop } from "@/lib/store";
import CustomSelect from "@/components/CustomSelect";
import PayNowButton from "@/components/PayNowButton";

/** One order, in full: the previous build's fetch and fields —
 *  Phase B (Group 4) skin: card panels, the token status pill,
 *  and the returns form on house controls (CustomSelect, .input)
 *  instead of the native select it shipped with. */

function statusTone(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("deliver") || s.includes("complete")) return "mk-status--success";
  if (s.includes("cancel") || s.includes("refund") || s.includes("fail")) return "mk-status--danger";
  return "mk-status--progress";
}
export default function MyOrderDetailPage() {
  const { user, ready, expireSession, openAuth } = useShop();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<MyOrder | null>(null);
  const [currency, setCurrency] = useState("PKR");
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
      .then((config) => setCurrency(config.currency || "PKR"))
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
      <div className="wrap mk-scope py-16 text-center">
        <h1 className="font-display text-2xl font-semibold text-cream">Order not found</h1>
        <p className="mt-2 text-muted">{error}</p>
        <Link href="/account/orders" className="btn btn--primary btn--sm mt-6">
          Back to My Orders
        </Link>
      </div>
    );
  }
  if (!order) return <p className="wrap py-16 text-center text-muted">Loading order…</p>;

  return (
    <div className="wrap mk-scope max-w-3xl py-12 md:py-16">
      <Link href="/account/orders" className="vlink">← My Orders</Link>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="h1-page">{order.orderNumber}</h1>
        <span className={`mk-status ${statusTone(order.status)}`}>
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
              <dd className="text-success">−{formatMoney(order.discount, currency)}</dd>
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

      <ReturnsSection orderId={order._id} token={user.token} currency={currency} orderStatus={order.status} />

      {order.canPayOnline && (
        <section className="panel panel--pad mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted">
            This order is placed but <span className="font-semibold text-cream">not yet paid</span> — complete the payment to finish it.
          </p>
          <PayNowButton orderId={order._id} token={user.token} paymentMethod={order.paymentMethod} />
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

const RETURN_STATUS_TEXT: Record<string, string> = {
  requested: "Requested — we're reviewing it",
  approved: "Approved — please send the item(s) back",
  received: "Received — your refund is being processed",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

function refundText(ret: MyReturn, currency: string): string {
  if (ret.status !== "completed") return "";
  if (ret.refundMethod === "stripe") return `Refunded through Stripe: ${formatMoney(ret.refundAmount, currency)}.`;
  if (ret.refundMethod === "stripe-manual") return `Refund of ${formatMoney(ret.refundAmount, currency)} recorded by the store.`;
  if (ret.refundMethod === "internal") return `Refund recorded: ${formatMoney(ret.refundAmount, currency)}.`;
  if (ret.refundMethod === "none") return "No refund was due — this order was not paid.";
  return "";
}

/** Returns for this order: existing requests with their live status,
 *  plus the request form while the order is inside its return window. */
function ReturnsSection({ orderId, token, currency, orderStatus }: { orderId: string; token: string; currency: string; orderStatus: string }) {
  const [info, setInfo] = useState<OrderReturnsInfo | null>(null);
  const [open, setOpen] = useState(false);
  const [qtys, setQtys] = useState<Record<number, number>>({});
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [formError, setFormError] = useState("");

  const load = () => {
    apiCall<OrderReturnsInfo>("GET", `/api/storefront/me/orders/${orderId}/returns`, undefined, token)
      .then(setInfo)
      .catch(() => {});
  };
  useEffect(load, [orderId, token]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!info) return null;
  const showSection = info.returns.length > 0 || orderStatus === "delivered";
  if (!showSection) return null;

  const submit = async () => {
    const items = Object.entries(qtys)
      .map(([lineIndex, quantity]) => ({ lineIndex: Number(lineIndex), quantity }))
      .filter((i) => i.quantity > 0);
    if (!items.length) { setFormError("Choose at least one item to return."); return; }
    if (!reason) { setFormError("Please choose a reason."); return; }
    setBusy(true);
    setFormError("");
    try {
      await apiCall<MyReturn>("POST", `/api/storefront/me/orders/${orderId}/returns`, { items, reason, note }, token);
      setOpen(false);
      setQtys({});
      setReason("");
      setNote("");
      setMessage("Your return request has been sent. We'll email you as it progresses.");
      load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Your return request could not be sent.");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (ret: MyReturn) => {
    setBusy(true);
    try {
      await apiCall<MyReturn>("POST", `/api/storefront/me/returns/${ret._id}/cancel`, {}, token);
      load();
    } catch { /* the list reload shows the true state */ } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel panel--pad mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-medium text-cream">Returns</h2>
        {info.returnable && !open && (
          <button type="button" className="btn btn--primary btn--sm" onClick={() => setOpen(true)}>
            Request a return
          </button>
        )}
      </div>

      {message && <p className="mt-3 text-sm text-success">{message}</p>}
      {!info.returnable && info.returns.length === 0 && (
        <p className="mt-3 text-sm text-muted">{info.returnMessage}</p>
      )}
      {info.returnable && (
        <p className="mt-2 text-sm text-muted">
          You can request a return within {info.windowDays} days of delivery
          {info.deadline ? ` (until ${new Date(info.deadline).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })})` : ""}.
        </p>
      )}

      {info.returns.length > 0 && (
        <ul className="mt-4 space-y-4">
          {info.returns.map((ret) => (
            <li key={ret._id} className="border-t border-line pt-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-cream">{RETURN_STATUS_TEXT[ret.status] || ret.status}</span>
                <span className="text-muted-2">{ret.createdAt ? new Date(ret.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : ""}</span>
              </div>
              <ul className="mt-2 space-y-1 text-muted">
                {ret.items.map((item, i) => (
                  <li key={i}>{item.name}{item.variant ? ` — ${item.variant}` : ""} × {item.quantity} — {formatMoney(item.price * item.quantity, currency)}</li>
                ))}
              </ul>
              <p className="mt-1.5 text-muted">Reason: {ret.reason}</p>
              {ret.adminNote && <p className="mt-1 text-muted">Note from the store: {ret.adminNote}</p>}
              {refundText(ret, currency) && <p className="mt-1 text-success">{refundText(ret, currency)}</p>}
              {ret.status === "requested" && (
                <button type="button" disabled={busy} className="vlink mt-2" onClick={() => void cancel(ret)}>
                  Cancel this return request
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {open && info.returnable && (
        <div className="mt-5 border-t border-line pt-5">
          <p className="text-sm font-semibold text-cream">What are you returning?</p>
          <ul className="mt-3 space-y-3">
            {info.lines.map((line) => (
              <li key={line.lineIndex} className="flex flex-wrap items-center gap-3 text-sm">
                <span className="flex-1 text-muted">
                  {line.name}{line.variant ? ` — ${line.variant}` : ""}
                  <span className="block text-xs text-muted-2">
                    {line.remaining > 0 ? `${line.remaining} of ${line.ordered} can still be returned` : "Fully returned already"}
                  </span>
                </span>
                <label className="flex items-center gap-2 text-muted">
                  Qty
                  <input
                    type="number"
                    min={0}
                    max={line.remaining}
                    disabled={line.remaining === 0}
                    value={qtys[line.lineIndex] ?? 0}
                    onChange={(e) => setQtys((prev) => ({ ...prev, [line.lineIndex]: Math.max(0, Math.min(line.remaining, Number(e.target.value) || 0)) }))}
                    className="input w-20 px-2.5 py-1.5"
                  />
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <span className="flabel">Reason</span>
            <CustomSelect
              value={reason}
              onChange={setReason}
              ariaLabel="Reason for return"
              options={[
                { value: "", label: "Choose a reason…" },
                ...info.reasons.map((r) => ({ value: r, label: r })),
              ]}
            />
          </div>
          <label className="mt-3 block text-sm text-muted">
            Anything we should know? (optional)
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="input mt-1.5" />
          </label>
          {formError && <p className="mt-3 text-sm text-danger">{formError}</p>}
          <div className="mt-4 flex gap-3">
            <button type="button" disabled={busy} className="btn btn--primary btn--sm" onClick={() => void submit()}>
              {busy ? "Sending…" : "Send return request"}
            </button>
            <button type="button" disabled={busy} className="btn btn--sm" onClick={() => setOpen(false)}>
              Never mind
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
