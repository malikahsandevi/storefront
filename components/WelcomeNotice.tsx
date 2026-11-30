"use client";

// The post-signup welcome-coupon notice: when a registration was
// granted the shop's welcome coupon, the register response carries
// it and this banner says so once (the grant itself lives on the
// account — the coupon also appears in the customer's signed-in
// offers at cart/checkout). There is no customer welcome email
// template in the mailer, so this notice + the account-side offers
// are the delivery, by design.
import { useEffect, useState } from "react";
import type { StoreOffer } from "@/lib/api";
import { useShop } from "@/lib/store";

export default function WelcomeNotice() {
  const { welcomeNotice, dismissWelcomeNotice } = useShop();
  const [stored, setStored] = useState<StoreOffer | null>(null);

  useEffect(() => {
    if (welcomeNotice) return;
    try {
      const raw = sessionStorage.getItem("sf-welcome-notice");
      if (raw) setStored(JSON.parse(raw) as StoreOffer);
    } catch {
      /* no stored notice */
    }
  }, [welcomeNotice]);

  const offer = welcomeNotice || stored;
  if (!offer) return null;

  const dismiss = () => {
    setStored(null);
    dismissWelcomeNotice();
  };

  return (
    <div
      className="panel panel--pad fixed bottom-4 left-1/2 z-[90] w-[min(480px,calc(100vw-2rem))] -translate-x-1/2 shadow-2xl"
      role="status"
      data-welcome-notice
    >
      <p className="text-sm font-semibold text-cream">Welcome — your account is ready.</p>
      <p className="mt-1 text-sm text-muted">
        Your welcome coupon{" "}
        <span className="font-mono font-bold text-cream">{offer.code}</span> is saved in your
        offers — apply it at checkout and the discount is yours.
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="mt-3 rounded-full border border-line px-3.5 py-1.5 text-xs font-semibold text-cream transition hover:border-primary hover:text-primary"
      >
        Got it
      </button>
    </div>
  );
}
