import type { Metadata } from "next";
import CatalogBrowser, { type CatalogFilters } from "@/components/CatalogBrowser";
import Faq from "@/components/Faq";
import SectionHeading from "@/components/ui/SectionHeading";
import { faqItems } from "@/components/Sections";
import { IconCheck } from "@/components/icons";
import { SITE_URL, fetchCategories, fetchProducts, fetchStoreConfig, storeDisplayName } from "@/lib/api";

export async function generateMetadata(): Promise<Metadata> {
  const config = await fetchStoreConfig();
  const name = storeDisplayName(config);
  const description = `Browse the full ${name} catalog — search, filter by category and price, and order online with tracked delivery.`;
  return {
    title: "Shop",
    description,
    alternates: { canonical: `${SITE_URL}/shop` },
    openGraph: { title: `Shop | ${name}`, description, url: `${SITE_URL}/shop`, type: "website" },
  };
}

/**
 * The collection page, Phase B (Marketplace): a compact page
 * head (eyebrow, display title, trust ticks) above the facet bar
 * and card grid, then the compact FAQ. The old build's chain and
 * help-band slogan blocks are gone per the brief — every fact
 * they carried lives in the FAQ, the footer or the home trust
 * row. Data fetching and filter parameters are unchanged.
 */
export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const filters: CatalogFilters = {
    category: one(params.category),
    brand: one(params.brand),
    q: one(params.q),
    min: one(params.min),
    max: one(params.max),
    sort: one(params.sort) || "newest",
    page: Math.max(1, parseInt(one(params.page) || "1", 10) || 1),
  };
  const [config, categories, result] = await Promise.all([
    fetchStoreConfig(),
    fetchCategories(),
    fetchProducts({
      category: filters.category,
      brand: filters.brand,
      search: filters.q,
      minPrice: filters.min,
      maxPrice: filters.max,
      sort: filters.sort,
      page: filters.page,
      limit: 24,
    }),
  ]);

  return (
    <>
      <div className="wrap">
        <div className="mk-phead">
          <p className="mk-phead__eyebrow">Catalog</p>
          <h1 className="mk-phead__title">Shop</h1>
          <ul className="mk-ticks">
            <li>
              <IconCheck /> Order tracking on every purchase
            </li>
            <li>
              <IconCheck /> Transparent pricing, confirmed at checkout
            </li>
          </ul>
        </div>
        <div className="mt-6 lg:mt-8">
          <CatalogBrowser
            basePath="/shop"
            categories={categories}
            products={result.products}
            total={result.total}
            page={result.page}
            pages={result.pages}
            filters={filters}
            currency={config.currency}
          />
        </div>
      </div>

      <section className="mk-sec" aria-labelledby="shop-faq-heading">
        <div className="wrap">
          <SectionHeading title="Good to know" id="shop-faq-heading" />
          <Faq items={faqItems(config)} />
        </div>
      </section>
    </>
  );
}
