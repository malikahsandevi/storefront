"use client";

import { useState } from "react";

/**
 * The newsletter band (Phase B home). The platform has no
 * newsletter endpoint yet, so joining works through the store's
 * own channels: submitting opens the visitor's email app with a
 * pre-addressed signup message to the store (or a WhatsApp chat
 * when the store has no email). Nothing is collected or stored
 * by this page, and the band hides entirely when the store has
 * no contact channel configured — no fake signup form.
 */
export default function NewsletterBand({
  storeName,
  contactEmail,
  whatsappUrl,
}: {
  storeName: string;
  contactEmail: string;
  whatsappUrl: string | null;
}) {
  const [email, setEmail] = useState("");
  const [note, setNote] = useState<string | null>(null);

  if (!contactEmail && !whatsappUrl) return null;

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    const address = email.trim();
    if (!address) return;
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
        <h3 className="mk-news__title">Get offers in your inbox</h3>
        <p className="mk-news__text">One short email when prices drop. No spam.</p>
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
