"use client";

import { useState } from "react";
import { apiCall } from "@/lib/api";

/**
 * The newsletter band (Phase B home). Joining stores the address
 * through the platform's newsletter endpoint; if that call fails,
 * it falls back to the store's own channels (email app / WhatsApp)
 * so a signup is never silently lost.
 */
export default function NewsletterBand({
  storeName,
  contactEmail,
  whatsappUrl,
  title,
  text,
}: {
  storeName: string;
  contactEmail: string;
  whatsappUrl: string | null;
  title?: string;
  text?: string;
}) {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState<string | null>(null);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim();
    if (!address) return;
    // Real signup first: the address is stored by the platform.
    // The email-app / WhatsApp path stays as a fallback only.
    try {
      await apiCall("POST", "/api/storefront/newsletter", { email: address });
      setNote("You are on the list — welcome aboard.");
      setEmail("");
      return;
    } catch {
      // fall through to the contact-channel fallback
    }
    if (contactEmail) {
      const subject = encodeURIComponent(`Newsletter signup — ${storeName}`);
      const body = encodeURIComponent(
        `Please add ${address} to the ${storeName} newsletter list.`,
      );
      window.location.href = `mailto:${contactEmail}?subject=${subject}&body=${body}`;
      setNote("Your email app is opening — just press send to finish joining.");
    } else if (whatsappUrl) {
      const text = encodeURIComponent(
        `Hi ${storeName}, please add ${address} to your newsletter list.`,
      );
      window.open(`${whatsappUrl}?text=${text}`, "_blank", "noreferrer");
      setNote("WhatsApp is opening — just press send to finish joining.");
    }
  };

  return (
    <div className="mk-news" data-reveal>
      <div>
        <h3 className="mk-news__title">{title || "Get offers in your inbox"}</h3>
        <p className="mk-news__text">{text || "One short email when prices drop. No spam."}</p>
      </div>
      <form className="mk-news__form" onSubmit={join}>
        <label className="sr-only" htmlFor="mk-news-email">
          Your email address
        </label>
        <input
          id="mk-news-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          className="mk-news__input"
        />
        <button type="submit" className="mk-news__btn">
          Join
        </button>
      </form>
      {note && (
        <p className="mk-news__note" role="status">
          {note}
        </p>
      )}
    </div>
  );
}
