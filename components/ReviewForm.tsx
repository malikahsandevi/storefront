"use client";

import { useState } from "react";
import Loader from "@/components/Loader";
import { apiCall, type CatalogProduct } from "@/lib/api";
import { useShop } from "@/lib/store";
import Button from "./ui/Button";

/** One star of the rating picker: the same SVG star the display
 *  Rating uses, filled by the button's own colour (`.mk-starbtn`). */
function StarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 3.1l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.5l-5.3 2.7 1.1-5.8-4.3-4.1 5.9-.8z" />
    </svg>
  );
}

/** The review form — account-only (Ahsan, 2026-11-26: "without
 *  login ye review na ho or review me email na ly"). A guest
 *  sees a sign-in prompt in place of the form (the button opens
 *  the auth popup; once signed in, the form takes its place).
 *  A signed-in customer gets rating + title + text ONLY — the
 *  name/email inputs are gone for good: the review carries the
 *  account's own identity, which the backend takes from the
 *  session token, and a quiet "Posting as …" line says whose.
 *  Reviews still land as pending, exactly as before. Phase B
 *  re-skinned the card, the star picker (SVG stars) and the
 *  buttons on the Marketplace layer; the gate and the submit
 *  are unchanged. */
export default function ReviewForm({ product }: { product: CatalogProduct }) {
  const { user, ready, openAuth } = useShop();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  if (!ready) {
    return (
      <div className="uicard mk-formcard">
        <Loader label="Loading reviews" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="uicard mk-formcard">
        <h3 className="font-display text-xl font-semibold text-cream">Write a review</h3>
        <p className="mt-2 text-sm text-muted">Sign in to write a review.</p>
        <Button size="sm" className="mt-4" onClick={() => openAuth("login")}>
          Sign In
        </Button>
      </div>
    );
  }

  if (state === "done") {
    return (
      <div className="uicard mk-formcard">
        <p className="font-semibold text-cream">Thank you for your review.</p>
        <p className="mt-1.5 text-sm text-muted">It is awaiting approval and will appear here once approved.</p>
      </div>
    );
  }

  const postingAs = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;

  return (
    <form
      className="uicard mk-formcard mk-scope"
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        setMessage("");
        try {
          await apiCall(
            "POST",
            "/api/storefront/reviews",
            {
              product: product._id,
              rating,
              title,
              content,
            },
            user.token,
          );
          setState("done");
        } catch (error) {
          setState("error");
          setMessage(error instanceof Error ? error.message : "Could not submit your review.");
        }
      }}
    >
      <h3 className="font-display text-xl font-semibold text-cream">Write a review</h3>
      <p className="mt-1.5 text-sm text-muted">Posting as {postingAs}</p>
      <div className="mt-2 flex items-center" role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={rating === star}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            onClick={() => setRating(star)}
            className={`mk-starbtn${star <= rating ? " is-on" : ""}`}
          >
            <StarIcon />
          </button>
        ))}
        <span className="ml-2 text-sm text-muted">{rating}/5</span>
      </div>
      <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Review title" className="input mt-3" aria-label="Review title" maxLength={100} />
      <textarea required value={content} onChange={(e) => setContent(e.target.value)} placeholder="What did you think of this product?" rows={4} className="input mt-3" aria-label="Review text" maxLength={1000} />
      {state === "error" && <p className="mt-3 text-sm font-medium text-danger" role="alert">{message}</p>}
      <Button type="submit" size="sm" loading={state === "sending"} className="mt-5">
        {state === "sending" ? "Submitting…" : "Submit Review"}
      </Button>
    </form>
  );
}
