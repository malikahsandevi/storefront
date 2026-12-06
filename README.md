# Storefront — Ahsan Mart

The customer-facing storefront for the e-commerce platform. It runs on
the SAME backend as the admin panel
([malikahsandevi/ecommerce-platform](https://github.com/malikahsandevi/ecommerce-platform)
repo) — the catalogue, checkout, coupons, shipping and order tracking
all come from the backend's `/api/storefront/*` endpoints, so prices,
stock and totals are always the server's real numbers.

**Live:** https://storefront-gilt-xi.vercel.app

Built with Next.js (App Router) + TypeScript + Tailwind CSS. Catalogue
pages (home, shop, categories, products) are server-rendered with ISR
so search engines see the real catalogue; cart, checkout and account
pages are interactive client pages. The design is the Phase B
"Marketplace" system — see [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

```mermaid
flowchart LR
    V[Visitor] --> S[Storefront<br/>Next.js, this repo]
    S -->|/api/storefront/*| B[Backend API<br/>platform repo]
    B --> D[(MongoDB Atlas)]
    B --> C[Cloudinary media]
```

## Run locally

The backend must be running first (platform repo,
`docs/DEVELOPER_GUIDE.md` there has the full 3-app walkthrough).

```bash
npm install
cp .env.example .env.local
```

For **local** development, edit `.env.local` to point at your local
backend:

```ini
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

```bash
npm run dev                      # http://localhost:3000
npm run build && npm run start   # production build
npm run test:e2e                 # Playwright suite (boots its own stack)
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the platform backend **without** `/api` (e.g. `https://ecommerce-backend-eta-one.vercel.app`); `lib/api.ts` adds the paths. |
| `NEXT_PUBLIC_SITE_URL` | This storefront's own public URL — canonical URLs, the sitemap and social cards. Set it to the real domain after deploying. |
| `NEXT_PUBLIC_STORE_NAME` | Fallback store name, used only until the name is set in the admin panel (Settings → General). The panel value wins. |

## Deploy on Vercel

1. Import this repo in Vercel (framework preset: Next.js — no build
   settings to change).
2. Add the three environment variables above for the Production
   environment (`NEXT_PUBLIC_SITE_URL` = the Vercel domain or the
   custom domain attached to the project).
3. Deploy. After the first deploy, submit `/sitemap.xml` in Google
   Search Console.

## Notes

- The store name, logo, currency, contact details and payment methods
  shown on the site come from the admin panel at runtime
  (Settings → General / Payments) — change them there, not in code.
  Server reads are ISR-cached for 60 seconds.
- Shipping methods and rates come from Settings → Shipping; when no
  methods are configured, checkout charges no shipping.
- Private pages (cart, checkout, account, login, register, wishlist,
  track order) are `noindex` and disallowed in `robots.txt`.
- Project-wide guides (developer setup, deployment, testing,
  security, the owner's admin guide, launch checklist) live in the
  platform repo's `docs/` folder.

## License

[MIT](LICENSE) — © Ahsan Ali
