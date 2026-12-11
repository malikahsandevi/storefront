"use client";

// Browser crash reporting for the storefront: window errors and
// unhandled promise rejections go to the backend's System Errors
// intake (grouped + counted in the admin panel). Deduped per
// session and capped so a render loop cannot flood the endpoint.

import { useEffect } from "react";
import { API_URL } from "@/lib/api";

export default function ErrorReporter() {
  useEffect(() => {
    const sent = new Set<string>();
    let count = 0;
    const report = (message: string, stack?: string) => {
      const key = `${message}|${(stack || "").slice(0, 200)}`;
      if (sent.has(key) || count >= 10) return;
      sent.add(key);
      count += 1;
      try {
        fetch(`${API_URL}/api/errors/report`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            source: "storefront",
            message: String(message).slice(0, 1000),
            stack: String(stack || "").slice(0, 8000),
            route: window.location.pathname,
          }),
          keepalive: true,
        }).catch(() => {});
      } catch {
        // Reporting must never break the shop.
      }
    };
    const onError = (event: ErrorEvent) =>
      report(event.message || "Unknown error", event.error?.stack);
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason as
        | { message?: string; stack?: string }
        | undefined;
      report(reason?.message || String(event.reason), reason?.stack);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
