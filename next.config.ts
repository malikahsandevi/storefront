import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Classic caching model on purpose: catalog pages use fetch-level
  // ISR (revalidate) and the account/cart pages are client-rendered.
  // The scaffold's experimental Cache Components mode blocked that
  // pattern at prerender time, so it stays off.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Baseline security headers on every response (Phase C, PC5-03):
  // the backend already sends its own set; the two Next.js frontends
  // shipped HSTS only. No CSP here — the storefront legitimately
  // loads Cloudinary media and inline theme styles, so framing is
  // locked down via X-Frame-Options + frame-ancestors is left to a
  // future, carefully-tested CSP.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
        ],
      },
    ];
  },
};

export default nextConfig;
