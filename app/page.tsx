import Link from "next/link";
import Faq from "@/components/Faq";
import Finder from "@/components/Finder";
import NewsletterBand from "@/components/NewsletterBand";
import ProductCard from "@/components/ProductCard";
import { faqItems } from "@/components/Sections";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import SectionHeading from "@/components/ui/SectionHeading";
import {
  IconArrow,
  IconBag,
  IconCash,
  IconCheck,
  IconGrid,
  IconReturns,
  IconSupport,
  IconTruck,
} from "@/components/icons";
import {
  discountPercent,
  fetchCategories,
  fetchProducts,
  fetchStoreConfig,
  formatMoney,
  SITE_URL,
  storeDisplayName,
  whatsAppUrl,
} from "@/lib/api";

/**
 * Home, Phase B (Marketplace — the approved Option A mockup):
 * hero (orange gradient, one clear message, real category lead)
 * → category tiles → deals strip + discounted grid → new
 * arrivals → best sellers (the admin-flagged featured set) →
 * product finder → brand strip → ONE trust row → compact FAQ →
 * newsletter band. Every figure is the store's live data; a
 * section with nothing real to show hides instead of faking
 * content, and an empty catalog gets an honest empty state.
 *
 * The data logic is the previous home's, unchanged: featured
 * and arrivals come from the same fetches, arrivals still
 * exclude the featured four and backfill, the hero lead still
 * names only categories that carry products, and the deals
 * strip still claims only the deepest REAL saving in the
 * catalog. The old home's repeated slogan blocks (facts ticker,
 * steps chain, verify ledger, help band, closing CTA) are gone
 * per the brief — every fact they carried lives on here in the
 * trust row, the FAQ, the hero chips or the footer.
 */

/** The category tiles' pastel cycle, from the approved mockup. */
const TILE_TINTS = [
  { bg: "#ffedd5", fg: "#c2410c" },
  { bg: "#ccfbf1", fg: "#0f766e" },
  { bg: "#dbeafe", fg: "#1d4ed8" },
  { bg: "#fce7f3", fg: "#be185d" },
  { bg: "#fef3c7", fg: "#b45309" },
  { bg: "#e0e7ff", fg: "#4338ca" },
  { bg: "#dcfce7", fg: "#15803d" },
  { bg: "#f3e8ff", fg: "#7e22ce" },
];

const TRUST = [
  {
    Icon: IconCash,
    color: "var(--color-accent-dark)",
    title: "Cash on Delivery",
    text: "Pay at your doorstep, no card needed",
  },
  {
    Icon: IconTruck,
    color: "var(--sf-primary-dark)",
    title: "Tracked delivery",
    text: "Follow your order at every step",
  },
  {
    Icon: IconReturns,
    color: "var(--color-accent-dark)",
    title: "Easy returns",
    text: "Changed your mind? Simple returns",
  },
  {
    Icon: IconSupport,
    color: "var(--sf-primary-dark)",
    title: "Friendly support",
    text: "Real people, happy to help",
  },
];

export default async function HomePage() {
  const [config, categories, featured, arrivals, finderPool, catalog] = await Promise.all([
    fetchStoreConfig(),
    fetchCategories(),
    fetchProducts({ sort: "featured", limit: 4 }),
    fetchProducts({ sort: "newest", limit: 12 }),
    fetchProducts({ sort: "featured", limit: 24 }),
    fetchProducts({ sort: "newest", limit: 100 }),
  ]);
  const currency = config.currency;
  const name = storeDisplayName(config);
  // Top-level categories only: the tiles are the store's main
  // categories (the ones that carry photos) — the unfiltered list
  // let subcategories (no image → letter initial) crowd them out.
  const tiles = categories.filter((c) => !c.parent && c.productsCount > 0).slice(0, 7);
  // New Arrivals never repeats what Best Sellers already shows:
  // the featured four are removed and the row backfills with the
  // next newest, so it stays four wide when the catalog allows.
  const featuredIds = new Set(featured.products.map((p) => p._id));
  const arrivalProducts = arrivals.products.filter((p) => !featuredIds.has(p._id)).slice(0, 4);
  const pool = [...featured.products, ...arrivals.products].filter(
    (p, i, arr) => arr.findIndex((x) => x._id === p._id) === i,
  );
  // Deals: the catalog's real discounted products, deepest
  // saving first. The strip's claim is the true maximum saving
  // on that product's own category — never a written figure.
  const dealProducts = catalog.products
    .map((p) => ({ product: p, pct: discountPercent(p) }))
    .filter((x): x is { product: (typeof catalog.products)[number]; pct: number } => x.pct !== null)
    .sort((a, b) => b.pct - a.pct);
  const bestSaving = dealProducts[0] ?? null;
  const dealGrid = dealProducts.slice(0, 4).map((x) => x.product);
  const dealHref = bestSaving?.product.category
    ? `/category/${bestSaving.product.category.slug}`
    : "/shop";
  // Top brands: ranked by how many live products each brand has.
  const brandPages = await Promise.all(
    Array.from({ length: Math.max(0, catalog.pages - 1) }, (_, i) =>
      fetchProducts({ sort: "newest", limit: 100, page: i + 2 }),
    ),
  );
  const allCatalogProducts = [...catalog.products, ...brandPages.flatMap((x) => x.products)];
  const brandCounts = new Map<string, { brand: NonNullable<(typeof catalog.products)[number]["brand"]>; count: number }>();
  for (const p of allCatalogProducts) {
    if (!p.brand) continue;
    const key = p.brand.slug || p.brand.name;
    const entry = brandCounts.get(key);
    if (entry) entry.count += 1;
    else brandCounts.set(key, { brand: p.brand, count: 1 });
  }
  const brands = [...brandCounts.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 12)
    .map((x) => x.brand);
  // The hero lead names only categories that actually carry
  // products right now — never a hard-coded department the
  // catalog may not have.
  const heroCategoryNames = tiles.slice(0, 2).map((c) => c.name);
  const heroLead =
    heroCategoryNames.length > 1
      ? `Shop ${heroCategoryNames.join(" and ")} — real products, honest prices, delivered to your door.`
      : heroCategoryNames.length === 1
        ? `Shop ${heroCategoryNames[0]} — real products, honest prices, delivered to your door.`
        : "Real products, honest prices, delivered to your door.";
  const heroProduct = pool.find((p) => p.image);
  const paymentNames = config.paymentMethods.map((m) => m.name).filter(Boolean);
  const catalogEmpty =
    featured.products.length === 0 && arrivalProducts.length === 0 && tiles.length === 0;
  // Page Management (Settings): section visibility/order + promos.
  const pm = config.pageManagement;
  const DEFAULT_SECTIONS = ["hero", "categories", "deals", "arrivals", "bestsellers", "finder", "brands", "trust", "faq", "newsletter"];
  const sectionOrder = (id: string) => {
    const saved = pm.sections.find((entry) => entry.id === id);
    return (saved ? saved.order : DEFAULT_SECTIONS.indexOf(id)) * 10;
  };
  const sectionOn = (id: string) =>
    pm.sections.find((entry) => entry.id === id)?.enabled !== false;
  const promosAt = (placement: string) => pm.promos.filter((promo) => promo.placement === placement);
  const promoBlock = (placement: string, order: number) =>
    promosAt(placement).map((promo) => (
      <div key={promo.id} className="wrap" style={{ order }}>
        <section className={`mk-promo mk-promo--${promo.template}`} aria-label={promo.title}>
          <div>
            <span className="mk-promo__title">{promo.title}</span>
            {promo.subtitle && <span className="mk-promo__sub">{promo.subtitle}</span>}
          </div>
          {promo.ctaText && promo.ctaLink && (
            <Link href={promo.ctaLink} className="mk-promo__cta">{promo.ctaText}</Link>
          )}
        </section>
      </div>
    ));

  // Structured data for the store itself (Phase C, PC5-08): the
  // product pages already carry Product JSON-LD; the home page now
  // identifies the Organization and the WebSite (with its search
  // entry point) in the same style. Everything is config-derived —
  // the store's real name and URLs, never placeholders.
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name,
        url: SITE_URL,
        ...(config.logo ? { logo: config.logo } : {}),
        ...(config.contactEmail ? { email: config.contactEmail } : {}),
        ...(config.phone ? { telephone: config.phone } : {}),
      },
      {
        "@type": "WebSite",
        name,
        url: SITE_URL,
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/shop?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <div className="flex flex-col">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      {promoBlock("home-top", sectionOrder("hero") - 5)}
      {/* ── Hero ─────────────────────────────────────────────── */}
      {sectionOn("hero") && (
      <div className="wrap" style={{ order: sectionOrder("hero") }}>
        <section className="mk-hero" aria-label={`Welcome to ${name}`}>
          <div className="mk-hero__grid">
            <div>
              <p className="mk-hero__kick">{config.tagline || name}</p>
              <h1 className="mk-hero__h1">{pm.hero.title || "Fresh stock, fair prices, delivered to your home"}</h1>
              <p className="mk-hero__lead">{pm.hero.subtitle || heroLead}</p>
              <div className="mk-hero__ctas">
                <Link href={pm.hero.ctaLink || "/shop"} className="mk-hero__cta mk-hero__cta--solid">
                  {pm.hero.ctaText || "Shop now"} <IconArrow className="h-[18px] w-[18px]" />
                </Link>
                <Link
                  href={tiles.length ? "#categories" : "/shop"}
                  className="mk-hero__cta mk-hero__cta--ghost"
                >
                  Browse Categories
                </Link>
              </div>
              <ul className="mk-hero__chips">
                <li className="chip">
                  <IconCheck /> Order tracking on every purchase
                </li>
                <li className="chip">
                  <IconCheck /> Transparent pricing, confirmed at checkout
                </li>
                {paymentNames.length > 0 && (
                  <li className="chip">
                    <IconCheck /> Pay with {paymentNames[0]}
                    {paymentNames.length > 1 ? " & more" : ""}
                  </li>
                )}
              </ul>
            </div>

            <div className="mk-hero__vis" aria-hidden={heroProduct ? undefined : true}>
              {heroProduct ? (
                <Link
                  href={`/product/${heroProduct.slug}`}
                  className="mk-hero__fig"
                  aria-label={heroProduct.name}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={heroProduct.image}
                    alt={heroProduct.images[0]?.alt || heroProduct.name}
                    loading="lazy"
                  />
                  <span className="mk-hero__figcap">
                    {heroProduct.name} · <b>{formatMoney(heroProduct.price, currency)}</b>
                  </span>
                </Link>
              ) : (
                <IconBag />
              )}
            </div>
          </div>
        </section>
      </div>
      )}
      {promoBlock("below-hero", sectionOrder("hero") + 5)}

      {/* ── Categories ───────────────────────────────────────── */}
      {sectionOn("categories") && tiles.length > 0 && (
        <section id="categories" style={{ order: sectionOrder("categories") }} className="mk-sec scroll-mt-36" aria-labelledby="categories-heading">
          <div className="wrap">
            <SectionHeading title="Shop by category" id="categories-heading" href="/shop" hrefLabel="See all categories" />
            <div className="mk-cats" data-reveal>
              {tiles.map((category, i) => {
                const tint = TILE_TINTS[i % TILE_TINTS.length];
                return (
                  <Link key={category._id} href={`/category/${category.slug}`} className="mk-cat">
                    <span className="mk-cat__box" style={{ background: tint.bg, color: tint.fg }}>
                      {category.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={category.image} alt="" loading="lazy" />
                      ) : (
                        <span className="mk-cat__initial" aria-hidden>
                          {category.name.charAt(0)}
                        </span>
                      )}
                    </span>
                    <span className="mk-cat__name">{category.name}</span>
                  </Link>
                );
              })}
              <Link href="/shop" className="mk-cat">
                <span
                  className="mk-cat__box"
                  style={{ background: TILE_TINTS[7].bg, color: TILE_TINTS[7].fg }}
                >
                  <IconGrid />
                </span>
                <span className="mk-cat__name">All Categories</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ── Deals of the day ─────────────────────────────────── */}
      {sectionOn("deals") && dealGrid.length > 0 && (
        <section aria-label="Deals of the day" style={{ order: sectionOrder("deals") }}>
          <div className="wrap">
            <div className="mk-deal" data-reveal>
              <div>
                <span className="mk-deal__title">{pm.dealsTitle || "Deals of the day"}</span>
                <span className="mk-deal__sub">
                  {bestSaving
                    ? `Up to ${bestSaving.pct}% off ${bestSaving.product.category?.name || "selected products"}`
                    : "Fresh discounts, updated daily"}
                </span>
              </div>
              <Link href={dealHref} className="mk-deal__cta">
                Shop deals
              </Link>
            </div>
            <div className="mk-grid mt-4 lg:mt-5">
              {dealGrid.map((product) => (
                <ProductCard key={product._id} product={product} currency={currency} deal />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── New arrivals ─────────────────────────────────────── */}
      {sectionOn("arrivals") && arrivalProducts.length > 0 && (
        <section className="mk-sec" style={{ order: sectionOrder("arrivals") }} aria-labelledby="arrivals-heading">
          <div className="wrap">
            <SectionHeading title="New arrivals" id="arrivals-heading" href="/shop?sort=newest" />
            <div className="mk-grid">
              {arrivalProducts.map((product) => (
                <ProductCard key={product._id} product={product} currency={currency} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Best sellers (admin-flagged featured) ────────────── */}
      {sectionOn("bestsellers") && featured.products.length > 0 && (
        <section className="mk-sec" style={{ order: sectionOrder("bestsellers") }} aria-labelledby="bestsellers-heading">
          <div className="wrap">
            <SectionHeading title="Best sellers" id="bestsellers-heading" href="/shop" />
            <div className="mk-grid">
              {featured.products.map((product) => (
                <ProductCard key={product._id} product={product} currency={currency} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Empty catalog ────────────────────────────────────── */}
      {catalogEmpty && (
        <section className="mk-sec" style={{ order: 35 }} aria-label="Catalog status">
          <div className="wrap">
            <EmptyState
              icon={<IconBag />}
              title="The catalog is being stocked"
              text="Please check back soon — new products are on the way."
              action={<Button href="/shop">Browse the shop</Button>}
            />
          </div>
        </section>
      )}

      {/* ── Product finder ───────────────────────────────────── */}
      {sectionOn("finder") && !catalogEmpty && (
        <section className="mk-sec" style={{ order: sectionOrder("finder") }} aria-labelledby="finder-heading">
          <div className="wrap find__grid">
            <div className="find__intro">
              <SectionHeading
                title="Product finder"
                id="finder-heading"
                lead="Answer three short questions and see which product from the live catalog fits — including its real price and stock."
              />
              <ul className="find__points">
                <li>
                  <IconCheck /> Takes about 30 seconds
                </li>
                <li>
                  <IconCheck /> No sign-up, and nothing is stored
                </li>
                <li>
                  <IconCheck /> Prefer a human? The store answers directly — see the contact
                  details in the footer
                </li>
              </ul>
            </div>
            <div data-reveal>
              <Finder products={finderPool.products} categories={categories} currency={currency} />
            </div>
          </div>
        </section>
      )}

      {/* ── Brands ───────────────────────────────────────────── */}
      {promoBlock("above-brands", sectionOrder("brands") - 5)}
      {sectionOn("brands") && brands.length >= 2 && (
        <section className="mk-sec" style={{ order: sectionOrder("brands") }} aria-labelledby="brands-heading">
          <div className="wrap">
            <SectionHeading title="Top Brands" id="brands-heading" />
            <div className="mk-brands" data-reveal>
              {brands.map((brand) => (
                <Link
                  key={brand.slug || brand.name}
                  href={`/shop?brand=${encodeURIComponent(brand.slug || brand.name)}`}
                  className="mk-brand"
                  aria-label={`Shop ${brand.name} products`}
                >
                  {brand.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={brand.logo} alt={brand.name} loading="lazy" className="mk-brand__logo" />
                  ) : null}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Trust row (the store's service facts, once) ──────── */}
      {sectionOn("trust") && (
      <section className="mk-sec" style={{ order: sectionOrder("trust") }} aria-label="Why shop with us">
        <div className="wrap">
          <Card className="mk-trust" >
            {TRUST.map(({ Icon, color, title, text }) => (
              <div key={title} className="mk-trust__item">
                <span style={{ color }}>
                  <Icon />
                </span>
                <span>
                  <b>{title}</b>
                  <small>{text}</small>
                </span>
              </div>
            ))}
          </Card>
        </div>
      </section>
      )}

      {/* ── FAQ ──────────────────────────────────────────────── */}
      {sectionOn("faq") && (
      <section className="mk-sec" style={{ order: sectionOrder("faq") }} aria-labelledby="faq-heading">
        <div className="wrap">
          <SectionHeading title="Good to know" id="faq-heading" />
          <Faq items={faqItems(config)} />
        </div>
      </section>
      )}

      {/* ── Newsletter ───────────────────────────────────────── */}
      {sectionOn("newsletter") && pm.newsletter.enabled && (
      <div className="wrap" style={{ order: sectionOrder("newsletter") }}>
        <NewsletterBand
          storeName={name}
          contactEmail={config.contactEmail}
          whatsappUrl={whatsAppUrl(config.whatsapp)}
          title={pm.newsletter.title}
          text={pm.newsletter.text}
        />
      </div>
      )}
      {promoBlock("above-footer", 1000)}
    </div>
  );
}
