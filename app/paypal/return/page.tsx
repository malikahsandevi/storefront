"use client";

import Link from "next/link";
import Loader from "@/components/Loader";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { apiCall } from "@/lib/api";

/** PayPal return landing: PayPal sends the shopper back here after
 *  the hosted approval (its return_url names this page + the order
 *  id; PayPal appends its own token = the PayPal order id). This
 *  page does NOT trust the return: it asks the backend to verify
 *  and capture the payment, and only the backend's answer decides
 *  what is shown — "Payment confirmed" appears only when the
 *  backend says PayPal confirmed the money. */
function PaypalReturn() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId") || "";
  const paypalOrderId = searchParams.get("token") || "";
  const cancelled = searchParams.get("cancelled") === "1";
  const [state, setState] = useState<"working" | "paid" | "failed" | "cancelled" | "invalid">(
    cancelled ? "cancelled" : "working",
  );
  const [message, setMessage] = useState("");
  const ran = useRef(false);

  useEffect(() => {
    if (cancelled || ran.current) return;
    ran.current = true;
    if (!orderId || !paypalOrderId) {
      setState("invalid");
      return;
    }
    apiCall<{ paid: boolean }>(
      "POST", `/api/storefront/orders/${orderId}/paypal-capture`, { paypalOrderId },
    )
      .then(() => setState("paid"))
      .catch((err) => {
        setMessage(err instanceof Error ? err.message : "PayPal payment could not be confirmed.");
        setState("failed");
      });
  }, [cancelled, orderId, paypalOrderId]);

  return (
    <div className="panel panel--pad mt-7">
      {state === "working" && (
        <p className="text-sm leading-relaxed text-muted">Confirming your PayPal payment…</p>
      )}
      {state === "paid" && (
        <>
          <p className="text-sm leading-relaxed text-muted">
            Payment confirmed — thank you. Your order is paid and the store has been notified.
          </p>
          <Link href="/account/orders" className="btn btn--primary btn--block mt-5">
            View your orders
          </Link>
        </>
      )}
      {state === "failed" && (
        <>
          <p className="text-sm leading-relaxed text-muted" role="alert">
            {message || "PayPal payment could not be confirmed."} Your order is still placed but
            unpaid — you can pay it any time from your order page.
          </p>
          <Link href="/account/orders" className="btn btn--primary btn--block mt-5">
            Go to your orders
          </Link>
        </>
      )}
      {state === "cancelled" && (
        <>
          <p className="text-sm leading-relaxed text-muted">
            PayPal payment was cancelled — nothing was charged. Your order is still placed but
            unpaid, and you can pay it any time from your order page.
          </p>
          <Link href="/account/orders" className="btn btn--primary btn--block mt-5">
            Go to your orders
          </Link>
        </>
      )}
      {state === "invalid" && (
        <p className="text-sm leading-relaxed text-muted">
          This payment link is incomplete. Open your order from your account to pay it.
        </p>
      )}
      <Link href="/shop" className="mt-4 block text-center text-sm text-muted transition hover:text-cream">
        Continue shopping
      </Link>
    </div>
  );
}

export default function PaypalReturnPage() {
  return (
    <div className="wrap max-w-xl py-10 md:py-14">
      <p className="kicker">
        <span>Payment</span>
        <span className="kicker__bar" aria-hidden />
      </p>
      <h1 className="h1-page mt-4">PayPal Payment</h1>
      <Suspense fallback={<Loader label="Loading" />}>
        <PaypalReturn />
      </Suspense>
    </div>
  );
}
