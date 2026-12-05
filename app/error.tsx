"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Route error boundary (Phase B): the same language as the 404 —
 *  a plain apology, a retry that re-renders the segment, and the
 *  way back to the shop. The error itself is logged, never shown:
 *  production messages are generic by design (Next strips them),
 *  and a shopper needs the next step, not a stack trace. */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="wrap py-20 text-center md:py-24">
      <p aria-hidden className="mk-errnum">
        !
      </p>
      <h1 className="mk-phead__title mt-4">Something went wrong</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">
        This page hit a problem while loading. Trying again usually fixes it — and
        nothing in your cart or account is affected.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => retry()} className="uibtn uibtn--primary uibtn--lg">
          Try Again
        </button>
        <Link href="/shop" className="uibtn uibtn--ghost uibtn--lg">
          Go to Shop
        </Link>
        <Link href="/" className="uibtn uibtn--ghost uibtn--lg">
          Home
        </Link>
      </div>
    </div>
  );
}
