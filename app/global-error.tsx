"use client";

/** Last-resort error boundary: this replaces the root layout when
 *  the layout itself fails, so it renders its own document and
 *  carries its styling inline (global styles do not reach it).
 *  Colours are the Marketplace defaults, hard-coded here for the
 *  same reason the root layout keeps a fallback paint: this page
 *  must look right even when nothing else loaded. */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  void error;
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          background: "#fff9f2",
          color: "#1c1a15",
          fontFamily:
            'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
        }}
      >
        <title>Something went wrong — Ahsan Mart</title>
        <main
          style={{
            maxWidth: 560,
            margin: "0 auto",
            padding: "96px 20px",
            textAlign: "center",
          }}
        >
          <p
            aria-hidden
            style={{
              margin: 0,
              fontSize: 84,
              fontWeight: 700,
              lineHeight: 1,
              color: "#ea580c",
            }}
          >
            !
          </p>
          <h1 style={{ margin: "16px 0 0", fontSize: 30, fontWeight: 700 }}>
            Something went wrong
          </h1>
          <p style={{ margin: "12px auto 0", maxWidth: 420, lineHeight: 1.6, color: "#7d7462" }}>
            The store hit a problem while loading. Trying again usually fixes it —
            nothing in your cart or account is affected.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{
              marginTop: 28,
              minHeight: 52,
              padding: "0 26px",
              border: 0,
              borderRadius: 12,
              background: "#ea580c",
              color: "#fff",
              fontSize: 15,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try Again
          </button>
        </main>
      </body>
    </html>
  );
}
