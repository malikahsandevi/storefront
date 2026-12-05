# Phase B — Storefront Redesign (Marketplace, Option A)

Status: **complete and merged to `main`** (merge commit `32d2671`).
Direction picked by the owner from two rendered homepage mockups:
**Option A "Marketplace"** — warm cream ground, white cards, orange
primary (#EA580C), teal accent (#0D9488), Poppins display + Inter
body, with tasteful animations (transform/opacity only,
`prefers-reduced-motion` respected). The design system lives in
`docs/DESIGN_SYSTEM.md`.

Ground rule held throughout: **look rebuild only** — `lib/api.ts` /
`lib/store.tsx` logic and every existing behaviour are unchanged
(the one exception is a formatting-determinism fix in
`formatMoney`, below). Custom components only, lazy images,
English UI copy, toasts carry the main point only, no fake data.

## What was rebuilt, group by group

- **Group 1 — foundation, layout, home** (`e527e6b`, `30d33e4`,
  `551b0ea`): `--mkt-*` tokens, fonts, `components/ui/` primitives,
  config-driven announcement bar, header + mobile bottom nav,
  footer, home rebuilt to the approved mockup, motion system
  (hero entrance, scroll reveal, card hover lift, skeleton shimmer).
- **Group 2 — catalog + product** (`ce6b86a`, `9292ea5`): shop and
  category (page heads, category banner, facet panel, filter chips,
  grid), product page (gallery, buy panel, specs, reviews).
- **Group 3 — cart + checkout** (`58fd404`, `83096c1`, `02e3224`,
  `0aae8f8`, `4ce0790`): cart page + drawer, checkout, order-success
  and payment surfaces.
- **Group 4 — track, account, auth, static, errors** (`1528a55`,
  `9160a42`, `d3c38cf`, `b10eae4`, `5898346`):
  - **Track Order**: marketplace head, status pill + step timeline
    for both the guest result (from the API timeline) and the
    signed-in result (derived from the order record, dates only
    where the record carries one). The guest form and its
    byte-identical generic error are untouched logic.
  - **Account**: skin only. The owner's settled block spec is
    byte-identical in structure — Block 1 profile card with exactly
    ONE "Edit Profile" button and the single 920px editing popup
    (Profile Details grid First|Last|Phone, Email disabled;
    Address Street spans 3, City|State|ZIP one row; Password
    Current|New|Confirm one row), Block 2 stats strip with
    vertical dividers, Block 3 recent orders ≤6, Block 4 My
    Reviews 2-per-row ≤6, Block 5 My Collection. Endpoints
    unchanged (incl. `GET /me/reviews`, `POST /me/avatar`).
    Orders list + order detail restyled; the returns form's native
    `<select>` was replaced with the house `CustomSelect` (same
    value/onChange). Wishlist restyled (house heart icon, discount
    badge primitive).
  - **Auth**: AuthModal popup skin (logic untouched), forgot/reset
    password pages restyled, stale `/login` metadata corrected to
    "Sign in to your account." (guests can track without an
    account since Phase A).
  - **Static + errors**: /about /privacy /terms /returns on the
    shared marketplace frame (config-driven contact surfaces
    preserved, hide-if-empty); 404 restyled; **new** `app/error.tsx`
    and `app/global-error.tsx` in the same language (the app
    previously had no error boundary pages).
  - **`formatMoney` determinism fix** (`5898346`): Node's ICU
    renders PKR with 2 fraction digits, Chromium's with 0, which
    broke hydration on every server-rendered price (React error
    #418 on the product page). Explicit `minimumFractionDigits: 0,
    maximumFractionDigits: 2` makes both runtimes agree; the
    displayed format is the one shoppers already saw.

## Verification (all against the local stub, never live data)

- `npx tsc --noEmit` clean; production build green.
- Group 4 smoke suite (`~/workspace/phaseB-check/e2e-g4.mjs`):
  **44/44 pass** — guest tracking (wrong detail and nonexistent
  order return the byte-identical generic error; email and phone
  lookups succeed; 3-step delivered timeline), popup login,
  signed-in tracking (4-step timeline), account block spec
  (exactly one Edit Profile button, popup grids, real stat
  counts), orders list/detail, returns form with zero native
  selects, wishlist + suggestions rail, static pages, 404,
  forgot-password generic state.
- Group 3 checkout E2E re-run: **20/20 pass** (cart drawer,
  stepper totals, free-shipping note, coupon → checkout quote,
  guest popup, COD success with the new order-number format).
- Groups 1–2 spot checks: home/shop/category/product render;
  hydration crawl over 16 routes: **zero page errors** after the
  `formatMoney` fix (the product page previously threw #418).

## Lighthouse (local production build, mobile emulation)

Measured on this project's VM (1.5 shared vCPU) against the local
stub; absolute performance numbers are dominated by that CPU, so
the pre-redesign `main` build was measured in the same environment
for comparison:

| Page | Build | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|---|
| Home | pre-redesign | 49 / 42 (2 runs) | 88 | 100 | 100 |
| Home | Phase B | 44 / 61 (2 runs) | **92** | 100 | 100 |
| Product | pre-redesign | 38 | 92 | 100 | 100 |
| Product | Phase B | 35 | **96** | 100 | 100 |

Performance ranges overlap between the two builds (no measurable
regression; CLS 0.000 on both; JS payload within +3 KB — the home
page's extra requests are the owner-approved mockup sections,
lazy-loaded). Accessibility improved on both pages. Raw reports:
`~/workspace/phaseB-check/lighthouse/`.

## Screenshots

Design target (approved mockups): `~/workspace/phaseB-design/`
(`option-a-desktop-full.png`, `option-a-mobile.png`).
After, per group (360 + 1280): `~/workspace/phaseB-check/shots/`
— home `home-*-data.png`, shop/category/product `*-g2.png`,
cart/checkout/success `*-g3.png`, track/account/orders/wishlist/
auth/static/404 `*-g4.png`.

## Deferred (by design, not dropped)

- **Dark mode** for the storefront marketplace skin — later phase.
- **i18n / Urdu** for the storefront — later phase (admin i18n is
  unaffected).
- **Newsletter endpoint**: the home NewsletterBand still opens the
  visitor's email app — no backend endpoint exists; building one
  is a platform-repo task, out of Phase B's storefront scope.
- **Brand tiles** remain display-only (the catalog API has no
  brand filter parameter).
- **Header search** keeps the proven live-results panel from
  before the redesign.
