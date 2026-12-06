# Changelog — Storefront

Newest first. Backend/admin changes live in the platform repo's
CHANGELOG.

## 2026-12-06 — Phase D: documentation

- README refreshed (architecture, quick start, doc links);
  CHANGELOG / CONTRIBUTING / LICENSE added. The project's guides
  (developer, deployment, testing, security, admin user guide) live
  in the platform repo's `docs/`.

## 2026-12-06 — Phase C: audit fixes

- Checkout mints an idempotency key per attempt (double-submit can no
  longer create duplicate orders).
- Accessibility contrast fix (muted text token) and shop-page CLS
  brought to 0; E2E suite added under `e2e/` (Playwright: COD flow
  desktop + mobile, guest tracking, admin flow) — 7 passed /
  5 skipped / 0 failed at the audit baseline.

## 2026-12-05 — Phase B: Marketplace redesign

- Full rebuild in the owner-picked Marketplace design (deep orange
  `#EA580C`, teal `#0D9488`, warm off-white, Poppins + Inter) with
  animations (scroll reveal, card stagger, hover lift, reduced-motion
  respected): home, shop/category, product, cart, checkout, success,
  track order, account, auth, static pages, 404/error pages.
- New mobile bottom navigation; header search with live results and
  the mega-panel kept; the settled cart-drawer dual pill preserved.
- Fixed: pagination losing the active category filter; a `formatMoney`
  hydration mismatch (React #418) across 16 routes.
- Design system documented in `docs/DESIGN_SYSTEM.md`; phase report in
  `docs/PHASE_B_REPORT.md`.

## 2026-12-05 — Phase A: decisions round

- Per-page SEO completed (every route has its own canonical/OG —
  `/shop` no longer points at the home page); guest order tracking
  added (order # + email/phone); contact surfaces read the new
  Settings fields (WhatsApp, hours, socials, address).

## 2026-12-01 / 2026-12-02

- Product card rebuilt to the owner's spec (one Add to Cart, no
  tagline/spec rows, shorter cards).
- Stripe success landing now calls the backend's stripe-verify —
  paid orders confirm within about a minute (live-proven
  2026-12-02); PayPal checkout + return landing added.

## 2026-11-26 — Auth popup + customer recovery

- Login/signup became one popup (`AuthModal`); /login and /register
  are bounce routes. Forgot/reset password pages shipped.
- Checkout auto-fill + login-first prompt; reviews became
  signed-in-only; wishlist recommendations rail; mobile
  responsiveness pass; order tracking moved behind sign-in
  (superseded for guests by Phase A's guest tracking).
