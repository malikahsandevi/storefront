# Ahsan Mart — Storefront Design System

Phase B design foundation for the storefront redesign. This document defines the
tokens, fonts, and component specs that every Phase B page is built from. It is a
**specification only** — no component code ships until the owner picks a homepage
direction (Option A "Marketplace" or Option B "Premium Minimal").

**Ground rules (house rules, non-negotiable):**

- All logic and API calls stay exactly as they are (`lib/api.ts` is the single
  door). This system changes look, layout, and components only.
- **Custom components only.** No browser-default controls anywhere — no native
  `<select>`, date inputs, scrollbars, or disclosure widgets where a house
  component exists.
- **Brand colour comes from admin Settings → Appearance.** Components consume
  semantic colour *roles* (primary, secondary, …), never raw hex values. The two
  direction options propose default palettes; whichever is picked becomes the
  default the admin palette starts from.
- **Light theme is the required default.** Dark mode is optional and comes later.
- **Images lazy-load by default** (`loading="lazy"` / Next `priority` only on the
  hero). Reserve image space (aspect-ratio boxes) so nothing shifts (CLS < 0.1).
- **Motion is subtle:** 150–250 ms, ease-out, purposeful (state change, drawer,
  toast). `prefers-reduced-motion` disables non-essential motion. No heavy
  animation libraries for UI chrome.
- **Mobile-first:** design at 360 px first, then scale up. Tap targets ≥ 44 px.
  No horizontal scroll at 360 / 390 / 768 / 1024 / 1280 / 1536 px.
- **Copy:** short, human, English. No fake stats, no fake reviews, no lorem
  ipsum, no "0 products" placeholders. Prices always via the central formatter
  (`Rs 1,250` style, from `lib/api.ts`).

---

## 1. Design tokens

Tokens live as CSS variables on `:root` in `app/globals.css` and are mapped into
Tailwind v4 through `@theme` (the project uses Tailwind 4 — there is no
`tailwind.config.js`; the `@theme` block *is* the theme). Component code uses the
Tailwind utilities generated from these names (`bg-primary`, `text-muted`,
`rounded-lg`, `shadow-card`, …) — never raw values.

### 1.1 Colour roles

Brand roles are **fed by the admin palette** (the existing `--sf-*` variables
injected by `lib/theme.ts`); status and neutral scales are fixed by this system
so meaning never changes when the owner recolours the store.

| Role | CSS variable | Tailwind | Source / meaning |
|---|---|---|---|
| Primary | `--color-primary` | `bg-primary`, `text-primary` | Admin palette primary. Main actions, links, active states. |
| Primary dark | `--color-primary-dark` | `bg-primary-dark` | Hover/pressed shade of primary (derived, `color-mix` −26% black). |
| Primary soft | `--color-primary-soft` | `bg-primary-soft` | Primary at ~10% tint. Selected chips, icon discs, badges. |
| Secondary | `--color-secondary` | `bg-secondary` | Admin palette secondary. Supporting surfaces, secondary buttons. |
| Accent | `--color-accent` | `text-accent`, `bg-accent` | Deal/discount highlights, price-drop markers. Used sparingly. |
| Success | `--color-success` | `text-success`, `bg-success-soft` | Fixed `#15803d` (soft bg `#dcfce7`). In stock, order placed, COD confirmed. |
| Warning | `--color-warning` | `text-warning`, `bg-warning-soft` | Fixed `#b45309` (soft bg `#fef3c7`). Low stock ("Only 3 left"), pending states. |
| Danger | `--color-danger` | `text-danger`, `bg-danger-soft` | Fixed `#b91c1c` (soft bg `#fee2e2`). Errors, out of stock, destructive actions. |
| Info | `--color-info` | `text-info` | Fixed `#1d4ed8`. Neutral notices, tracking updates. |

**Neutral scale** (fixed, warm-grey; text/background roles still follow the
admin palette's text/background so light/dark keeps working):

| Token | Value | Use |
|---|---|---|
| `--color-neutral-0` | `#ffffff` | Card surface on light theme |
| `--color-neutral-50` | `#faf9f7` | Page background tint (light) |
| `--color-neutral-100` | `#f3f1ec` | Subtle surface, skeleton base |
| `--color-neutral-200` | `#e5e1d8` | Hairline borders, dividers |
| `--color-neutral-300` | `#cfc9bc` | Strong borders, disabled text on light |
| `--color-neutral-400` | `#a39a89` | Placeholder text, muted icons |
| `--color-neutral-500` | `#7d7462` | Secondary text (muted) |
| `--color-neutral-600` | `#5c5546` | Body text on light tint surfaces |
| `--color-neutral-700` | `#423d31` | Headings on light |
| `--color-neutral-900` | `#1c1a15` | Primary text (light theme) |

Text/background semantic aliases (already in use, kept): `--color-ink`
(background), `--color-surface`, `--color-surface-2`, `--color-line`,
`--color-cream` (primary text), `--color-muted`, `--color-muted-2`. New code
prefers the role names above; aliases remain for compatibility during migration.

**Contrast:** every text/background pairing must reach WCAG 2.1 AA (≥ 4.5:1 for
body text, ≥ 3:1 for large text and UI glyphs). Status colours above are chosen
to pass on white and on their soft backgrounds.

### 1.2 Spacing scale

4 px base, Tailwind default scale named semantically:

| Token | Value | Typical use |
|---|---|---|
| `--space-1` | 4 px | Icon-to-label gaps |
| `--space-2` | 8 px | Inline groups, chip padding |
| `--space-3` | 12 px | Card inner gaps, grid gap (mobile) |
| `--space-4` | 16 px | Page side padding (mobile), card padding |
| `--space-5` | 20 px | Card padding (desktop) |
| `--space-6` | 24 px | Section inner spacing |
| `--space-8` | 32 px | Grid gap (desktop) |
| `--space-10` | 40 px | Section top/bottom (mobile) |
| `--space-12` | 48 px | Section top/bottom (tablet) |
| `--space-16` | 64 px | Section top/bottom (desktop) |

Page container: full width with `padding-inline: var(--space-4)` on mobile,
centred `max-width: 1280px` from `lg` up.

### 1.3 Radius

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | 8 px | Chips, badges, inputs (compact) |
| `--radius-md` | 12 px | Buttons, inputs, small cards |
| `--radius-lg` | 16 px | Product cards, panels |
| `--radius-xl` | 24 px | Hero, modals, drawers (top corners) |
| `--radius-full` | 9999 px | Pills, avatar discs, stepper buttons |

### 1.4 Shadows

Soft, warm-tinted, light-theme first. No glow effects on light surfaces.

| Token | Value | Use |
|---|---|---|
| `--shadow-card` | `0 1px 2px rgb(28 26 21 / 0.05), 0 4px 16px -8px rgb(28 26 21 / 0.10)` | Product cards, panels at rest |
| `--shadow-raised` | `0 2px 4px rgb(28 26 21 / 0.06), 0 12px 32px -12px rgb(28 26 21 / 0.18)` | Hover lift, dropdowns, mini-cart |
| `--shadow-overlay` | `0 24px 64px -16px rgb(28 26 21 / 0.35)` | Modals, drawers |
| `--shadow-sticky` | `0 1px 0 var(--color-line), 0 8px 24px -16px rgb(28 26 21 / 0.25)` | Sticky header / bottom bar on scroll |

### 1.5 Typography scale

Two typefaces via `next/font` (self-hosted, `display: swap`) — see §2.

| Style | Token | Size / line-height | Weight | Use |
|---|---|---|---|---|
| Display | `--text-display` | 34 / 40 px (mobile) → 52 / 58 (desktop) | Display 700 | Hero headline only |
| H1 | `--text-h1` | 28 / 34 → 36 / 42 | Display 700 | Page titles |
| H2 | `--text-h2` | 22 / 28 → 26 / 32 | Display 600 | Section heads |
| H3 | `--text-h3` | 18 / 24 | Display 600 | Card titles, panel heads |
| Body | `--text-body` | 15 / 24 | Body 400 | Default text |
| Body-sm | `--text-body-sm` | 13.5 / 20 | Body 400 | Card meta, captions |
| Caption | `--text-caption` | 12 / 16 | Body 500 | Labels, badges, timestamps |
| Price | `--text-price` | 17 / 22 | Body 700 | Prices (tabular numerals) |
| Price-lg | `--text-price-lg` | 24 / 30 | Body 700 | Product page price block |

Prices and counts use `font-variant-numeric: tabular-nums` so columns never
jitter. Headings never use the body font and body text never uses the display
font.

### 1.6 Z-index

| Token | Value | Use |
|---|---|---|
| `--z-base` | 0 | Normal flow |
| `--z-sticky` | 40 | Sticky header, mobile bottom nav, sticky add-to-cart bar |
| `--z-dropdown` | 50 | Search suggestions, menus |
| `--z-drawer` | 60 | Cart drawer, filter drawer, category drawer |
| `--z-modal` | 70 | Modals, auth popup |
| `--z-toast` | 80 | Toasts |
| `--z-overlay-top` | 90 | Security/confirmation layers above modals |

### 1.7 Breakpoints

Tailwind defaults, mobile-first: `sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280 ·
`2xl` 1536. Product grid: 2 columns mobile → 3 at `md` → 4 at `xl`.

---

## 2. Fonts

- **Display + body pair, chosen with the direction** (each option names its
  pair; both pairs are loaded the same way):
  - Option A: **Poppins** (display) + **Inter** (body).
  - Option B: **Sora** (display) + **Inter** (body).
- Loaded with `next/font/google`, self-hosted by Next, `display: "swap"`,
  exposed as `--font-display` / `--font-body` CSS variables and consumed
  through the `@theme` font tokens. Subsets: `latin` only at launch.
- **Urdu (ready, not active):** **Noto Nastaliq Urdu** is specified as the Urdu
  display/body face. It is loaded *only* when Urdu is switched on later (a
  separate `next/font` instance gated on the locale), with `dir="rtl"` layout
  support — the token system is direction-agnostic (logical properties:
  `padding-inline`, `margin-inline`, `inset-inline` in new components). No Urdu
  font bytes ship to English visitors.
- Fallback stack: `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
  sans-serif` so first paint is never blocked on the webfont.

---

## 3. Component inventory (`/components/ui`)

Every component handles **loading, empty, error, and success** states where it
touches data; every interactive element has a visible focus ring
(`outline: 2px solid var(--color-primary); outline-offset: 2px`) and a ≥ 44 px
tap target on touch layouts. All controls are house-built — no native
`<select>`, checkbox, radio, or date input rendering.

| Component | Spec (one line) |
|---|---|
| **Button** | Variants `primary` / `secondary` / `ghost` / `danger`; sizes `sm` 36 px, `md` 44 px, `lg` 52 px; `loading` shows a spinner and disables; full-width modifier for mobile CTAs. |
| **IconButton** | 44 px square (40 px desktop-compact), icon-only with required `aria-label`; used for wishlist heart, cart, search, close. |
| **Input** | Label above, 48 px field, helper/error text below in caption size; error state = danger border + message, never colour alone. |
| **Select** | House dropdown (button + listbox panel) replacing native select; keyboard navigable, closes on outside click/Esc. |
| **Textarea** | Same chrome as Input, auto-min-height 96 px, character count optional. |
| **Checkbox** | House 22 px box with check mark, label inline; indeterminate state supported for filter groups. |
| **Radio** | House 22 px ring with filled dot; group labelled with `<fieldset>` semantics. |
| **Quantity stepper** | Minus/plus IconButtons (44 px) around a centred tabular number; min 1, max = stock; disables minus at 1. |
| **Badge** | Caption-size pill: `discount` (accent, "−20%"), `stock-low` (warning), `stock-out` (danger), `new` (primary-soft), `cod` (neutral). |
| **Chip** | Selectable pill for filters/categories; selected = primary fill; removable variant shows an × for active filters. |
| **Card** | Product card: image (4:3 or 1:1 reserved box, lazy), category eyebrow, name (2-line clamp), rating stars, Price block, Add button; hover raises on desktop only. |
| **Skeleton** | Neutral-100 blocks with a soft pulse (disabled under reduced-motion) matching the real layout's boxes exactly. |
| **Modal / Drawer** | Modal centred (desktop) / bottom-sheet (mobile); drawer slides from inline-end; both: backdrop, Esc + backdrop-click close (= cancel), focus trapped, `--z-modal`/`--z-drawer`. |
| **Toast** | Bottom-centre on mobile, bottom-inline-end on desktop; **main point only** (status, no details), auto-dismiss, `--z-toast`. |
| **Tabs** | Underline indicator (2 px primary), scrollable row on mobile, arrow-key navigation. |
| **Accordion** | House disclosure with rotating chevron, one-open or multi-open; used for FAQ and product sections on mobile. |
| **Breadcrumb** | Caption-size trail with `/` separators, current page muted; collapses to "← Back to {parent}" on small screens. |
| **Pagination** | Prev/next + page numbers (windowed), URL-synced; "Load more" button variant for the shop grid on mobile. |
| **Rating stars** | 5 stars, filled/half/empty from the real average; read-only display + interactive variant for the review form; always paired with the numeric average and count. |
| **Price** | Current price (price style) + struck compare-at price (muted) + discount Badge; formats through the central formatter only. |
| **EmptyState** | Icon disc, one-line title, one-line explanation, one action button ("Browse products", "Clear filters"). |
| **ErrorState** | Same shell as EmptyState with danger icon and a Retry button; never shows raw error text or fake zeros. |
| **Spinner** | 20 px ring in primary, used inside buttons and small inline loaders; full-page loading uses Skeletons instead. |

**Composite patterns** (built from the above, specified in page builds):
sticky header (logo, search with suggestions overlay, account, wishlist, cart
with counts), announcement bar (from admin settings), mobile bottom nav
(Home · Categories · Search · Cart · Account), mini-cart drawer, filter drawer,
product gallery, status timeline (track order), free-shipping progress bar.

---

## 4. Usage — do / don't

**Do**

- Consume colour, spacing, radius, and shadow **only through tokens/utilities**;
  a new value means a new token, proposed in this doc first.
- Keep the primary action singular per view: one filled primary button; the
  rest secondary/ghost.
- Show real data or an honest state (skeleton → content, or EmptyState /
  ErrorState). Hide a section entirely when it has no real content (e.g. the
  reviews section when there are no reviews).
- Keep trust copy **once**: one short trust row on the home page (COD, tracked
  delivery, easy returns, support). No repeated slogan blocks.
- Lazy-load every image below the first viewport; give every image a meaningful
  `alt` and a reserved aspect box.
- Keep all strings in the messages file so Urdu can be switched on without a
  redesign; use logical (inline) CSS properties in new components.

**Don't**

- Don't hardcode brand hexes, phone numbers, emails, or URLs in components —
  contact and commerce values come from admin Settings / env.
- Don't use native browser controls, default scrollbars, or emoji as UI icons
  (icons are inline SVG in `currentColor`).
- Don't invent stats, ratings, review counts, or "bestseller" claims; badges
  derive from real fields (discount %, stock, admin flags) only.
- Don't animate layout properties or exceed 250 ms; no parallax, no heavy
  libraries for chrome.
- Don't put details in toasts — main point only.
- Don't shrink a redesign by dropping information: everything the current UI
  shows stays visible, only better organised.

---

## 5. Direction options (owner picks one)

- **Option A — "Marketplace":** warm energetic default palette (deep orange
  primary, teal accent, warm off-white ground), Poppins + Inter, dense
  Daraz/Foodpanda-style grid, colourful category tiles, deal strip.
- **Option B — "Premium Minimal":** clean white ground, deep green primary,
  Sora + Inter, generous whitespace, editorial hero, soft-shadow cards.

Mockups: `~/workspace/phaseB-design/option-a.html`, `option-b.html` (+ desktop
variants and screenshots in the same folder). Building starts only after the
owner's pick.
