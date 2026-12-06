# Contributing

The storefront is one half of a production system — the platform repo
(backend + admin) holds the shared guides. Start with its
`docs/DEVELOPER_GUIDE.md`.

## Workflow

1. Branch from `main` (`phase-x-…`, `fix/…`, `feat/…`); `main` deploys
   to Vercel automatically.
2. Stage files by explicit path; scoped commits with type prefixes
   (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
3. Before merging: `npm run build` green, and `npm run test:e2e`
   green when a customer flow changed (the suite boots its own local
   stack — see the platform repo's `docs/TESTING.md`).

## Rules specific to this repo

- All catalogue data comes from the backend via `lib/api.ts` — never
  hard-code products, prices or settings in components.
- Product cards are the shared `components/ProductCard.tsx` only.
- Money is formatted with `formatMoney()` (Settings-driven currency);
  never hard-code a currency symbol.
- New pages need full metadata (title, description, canonical, Open
  Graph); private pages join the `noindex` set in `app/robots.ts`.
- The design system is `docs/DESIGN_SYSTEM.md` (Phase B Marketplace) —
  new UI follows its tokens (`--mkt-*` layer in `app/globals.css`).
- Never commit a real `.env.local`.
