import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CatalogBrowser, { type CatalogFilters } from "@/components/CatalogBrowser";
import Faq from "@/components/Faq";
import SectionHeading from "@/components/ui/SectionHeading";
import { faqItems } from "@/components/Sections";
import { IconCheck } from "@/components/icons";
import { SITE_URL, fetchCategories, fetchProducts, fetchStoreConfig } from "@/lib/api";

async function findCategory(slug: string) {
  const categories = await fetchCategories();
  return categories.find((c) => c.slug === slug) || null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await findCategory(slug);
  if (!category) return { title: "Category not found" };
  const description =
    category.description ||
    `Shop ${category.name} — browse products, compare prices and order online with tracked delivery.`;
  return {
    title: category.name,
    description,
    alternates: { canonical: `${SITE_URL}/category/${category.slug}` },
    openGraph: {
      title: category.name,
      description,
      url: `${SITE_URL}/category/${category.slug}`,
      ...(category.image ? { images: [{ url: category.image, alt: category.name }] } : {}),
    },
  };
}

/** A category collection, Phase B (Marketplace): the same grid
 *  system as the shop page, headed by a banner card carrying the
 *  category's own image, name and description, with subcategory
 *  chips when the category has children. Data fetching and
 *  filter parameters are unchanged. */
export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const category = await findCategory(slug);
  if (!category) notFound();

  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const filters: CatalogFilters = {
    q: one(query.q),
    min: one(query.min),
    max: one(query.max),
    sort: one(query.sort) || "newest",
    page: Math.max(1, parseInt(one(query.page) || "1", 10) || 1),
  };
  const [config, categories, result] = await Promise.all([
    fetchStoreConfig(),
    fetchCategories(),
    fetchProducts({
      category: slug,
      search: filters.q,
      minPrice: filters.min,
      maxPrice: filters.max,
      sort: filters.sort,
      page: filters.page,
      limit: 24,
    }),
  ]);
  const subcategories = categories.filter((c) => c.parent?._id === category._id);

  return (
    <>
      <div className="wrap">
        <div className="mk-cathead">
          <div className="mk-cathead__body">
            {category.parent && (
              <Link href={`/category/${category.parent.slug}`} className="mk-cathead__parent">
                ← {category.parent.name}
              </Link>
            )}
            <p className="mk-phead__eyebrow">Category</p>
            <h1 className="mk-phead__title">{category.name}</h1>
            {category.description && <p className="mk-phead__lead">{category.description}</p>}
            <ul className="mk-ticks">
              <li>
                <IconCheck /> Order tracking on every purchase
              </li>
              <li>
                <IconCheck /> Transparent pricing, confirmed at checkout
              </li>
            </ul>
          </div>
          {category.image && (
            <div className="mk-cathead__media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={category.image} alt={category.name} loading="lazy" />
            </div>
          )}
        </div>
        <div className="mt-6 lg:mt-8">
          <CatalogBrowser
            basePath={`/category/${slug}`}
            categories={categories}
            products={result.products}
            total={result.total}
            page={result.page}
            pages={result.pages}
            filters={filters}
            currency={config.currency}
            lockedCategory={slug}
            subcategories={subcategories}
            categoryName={category.name}
          />
        </div>
      </div>

      <section className="mk-sec" aria-labelledby="cat-faq-heading">
        <div className="wrap">
          <SectionHeading title="Good to know" id="cat-faq-heading" />
          <Faq items={faqItems(config)} />
        </div>
      </section>
    </>
  );
}
