import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Faq from "@/components/Faq";
import ProductCard from "@/components/ProductCard";
import { BuyPanel, ProductGallery } from "@/components/ProductDetail";
import ReviewAvatar from "@/components/ReviewAvatar";
import ReviewForm from "@/components/ReviewForm";
import Card from "@/components/ui/Card";
import Rating from "@/components/ui/Rating";
import SectionHeading from "@/components/ui/SectionHeading";
import { faqItems } from "@/components/Sections";
import {
  SITE_URL,
  fetchCategories,
  fetchProductBySlug,
  fetchProductReviews,
  fetchProducts,
  fetchShippingOptions,
  fetchStoreConfig,
  formatMoney,
  storeDisplayName,
} from "@/lib/api";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const config = await fetchStoreConfig();
  const name = storeDisplayName(config);
  const title = product.metaTitle || product.name;
  const description =
    product.metaDescription ||
    product.description.slice(0, 160) ||
    `${product.name} — available at ${name}.`;
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/product/${product.slug}` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/product/${product.slug}`,
      type: "website",
      ...(product.image ? { images: [{ url: product.image, alt: product.name }] } : {}),
    },
    twitter: { card: "summary_large_image", title, description, images: product.image ? [product.image] : [] },
  };
}

/**
 * The product page, Phase B (Marketplace): breadcrumb, the
 * two-column buy block (gallery | category line, display title,
 * buy panel), then At a Glance (the spec card), Description,
 * You may also like (related products), Reviews and the compact
 * FAQ — every block and datum of the previous build, re-skinned
 * on the Marketplace layer. The old build's chain and help-band
 * slogan blocks are gone per the brief; their facts live in the
 * FAQ and the footer. Metadata and the Product JSON-LD are
 * unchanged.
 */
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) notFound();

  const config = await fetchStoreConfig();
  const name = storeDisplayName(config);
  const [reviews, related, shipping] = await Promise.all([
    fetchProductReviews(product._id),
    product.category
      ? fetchProducts({ category: product.category.slug, limit: 8, sort: "featured" })
      : Promise.resolve({ products: [], total: 0, page: 1, pages: 0 }),
    fetchShippingOptions(),
  ]);
  // The delivery line under the price tells the truth from the
  // store's own shipping setup: the configured method names and
  // the cheapest method's real charge as the starting price.
  // Zones and delivery options can still change the final cost,
  // so the line ends with the checkout caveat; with nothing
  // configured the panel keeps its plain "calculated at
  // checkout" note and no rates are ever invented here.
  let deliveryNote: string | null = null;
  if (shipping?.configured && shipping.methods.length > 0) {
    const cheapest = shipping.methods.reduce((a, b) => (b.charge < a.charge ? b : a));
    const names = shipping.methods.map((m) => m.name).join(" · ");
    deliveryNote =
      cheapest.charge > 0
        ? `Delivery from ${formatMoney(cheapest.charge, config.currency)} — ${names}.`
        : `Delivery available — ${names}.`;
    if (cheapest.freeAbove) {
      deliveryNote += ` Free with ${cheapest.name} on orders over ${formatMoney(cheapest.freeAbove, config.currency)}.`;
    }
    if (cheapest.estimatedDays) {
      deliveryNote += ` Estimated ${cheapest.estimatedDays} days with ${cheapest.name}.`;
    }
    deliveryNote += " Final cost calculated at checkout.";
  }
  const relatedProducts = related.products.filter((p) => p._id !== product._id).slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.sku,
    ...(product.image ? { image: [product.image] } : {}),
    ...(product.brand ? { brand: { "@type": "Brand", name: product.brand.name } } : {}),
    ...(product.reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.averageRating,
            reviewCount: product.reviewCount,
          },
        }
      : {}),
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}/product/${product.slug}`,
      priceCurrency: config.currency,
      price: product.price,
      availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@type": "Organization", name },
    },
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Shop", item: `${SITE_URL}/shop` },
      ...(product.category
        ? [
            {
              "@type": "ListItem",
              position: 3,
              name: product.category.name,
              item: `${SITE_URL}/category/${product.category.slug}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: product.category ? 4 : 3,
        name: product.name,
        item: `${SITE_URL}/product/${product.slug}`,
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      <div className="wrap pt-8 lg:pt-12">
        <nav aria-label="Breadcrumb" className="mk-crumb mb-6 lg:mb-8">
          <Link href="/">Home</Link>
          <span aria-hidden>/</span>
          <Link href="/shop">Shop</Link>
          {product.category && (
            <>
              <span aria-hidden>/</span>
              <Link href={`/category/${product.category.slug}`}>
                {product.category.name}
              </Link>
            </>
          )}
          <span aria-hidden>/</span>
          <span aria-current="page">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2 lg:gap-14">
          <ProductGallery product={product} />
          <div>
            {product.category && (
              <Link href={`/category/${product.category.slug}`} className="mk-eyebrow">
                {product.category.name}
              </Link>
            )}
            <h1 className="mk-ptitle">{product.name}</h1>
            <div className="mt-5">
              <BuyPanel product={product} currency={config.currency} deliveryNote={deliveryNote} />
            </div>
          </div>
        </div>
      </div>

      {/* ── At a Glance ── */}
      <section className="mk-block" aria-labelledby="glance-heading">
        <div className="wrap">
          <SectionHeading title="At a Glance" id="glance-heading" />
          <Card className="mk-spec" data-reveal>
            <dl>
              {product.category && (
                <div className="mk-spec__row">
                  <dt>Category</dt>
                  <dd>
                    <Link href={`/category/${product.category.slug}`}>
                      {product.category.name}
                    </Link>
                  </dd>
                </div>
              )}
              {product.brand && (
                <div className="mk-spec__row">
                  <dt>Brand</dt>
                  <dd>{product.brand.name}</dd>
                </div>
              )}
              <div className="mk-spec__row">
                <dt>SKU</dt>
                <dd>{product.sku}</dd>
              </div>
              <div className="mk-spec__row">
                <dt>Availability</dt>
                <dd>
                  {product.stock > 0
                    ? product.variants?.length
                      ? "In stock"
                      : `In stock — ${product.stock} available`
                    : "Out of stock"}
                </dd>
              </div>
              {product.attributes
                // Derived rows above already show these live —
                // never repeat a copied attribute (SKU/Brand/
                // Category/Availability) underneath them.
                .filter(
                  (attr) =>
                    !["sku", "brand", "category", "availability"].includes(
                      attr.name.trim().toLowerCase(),
                    ),
                )
                .map((attr) => (
                <div key={attr.name} className="mk-spec__row">
                  <dt>{attr.name}</dt>
                  <dd>{attr.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </section>

      {/* ── Description ── */}
      <section className="mk-block" aria-labelledby="desc-heading">
        <div className="wrap">
          <SectionHeading title="About this product" id="desc-heading" />
          <Card className="mk-ptext whitespace-pre-line" data-reveal>
            {product.description}
          </Card>
        </div>
      </section>

      {/* ── Related products ── */}
      {relatedProducts.length > 0 && (
        <section className="mk-block" aria-labelledby="related-heading">
          <div className="wrap">
            <SectionHeading
              title="You may also like"
              id="related-heading"
              href={product.category ? `/category/${product.category.slug}` : "/shop"}
              hrefLabel="View category"
            />
            <div className="mk-grid">
              {relatedProducts.map((item) => (
                <ProductCard key={item._id} product={item} currency={config.currency} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Reviews ── */}
      <section className="mk-block" aria-labelledby="reviews-heading">
        <div className="wrap">
          <SectionHeading title="Customer Reviews" id="reviews-heading" />
          {reviews.length === 0 ? (
            <Card className="mk-ptext" data-reveal>
              No reviews yet — be the first to share your experience.
            </Card>
          ) : (
            <ul className="grid gap-3">
              {reviews.map((review) => (
                <li key={review._id}>
                  <Card className="mk-review" data-reveal>
                    <div className="flex items-center gap-3">
                      <ReviewAvatar name={review.author.name} avatar={review.author.avatar} />
                      <div>
                        <p className="text-sm font-semibold text-cream">{review.author.name}</p>
                        <p className="flex items-center gap-2 text-xs text-muted-2">
                          <Rating rating={review.rating} />
                          {new Date(review.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 font-semibold text-cream">{review.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{review.content}</p>
                    {review.reply && (
                      <div className="mk-review__reply">
                        <p className="flex flex-wrap items-center gap-x-2 text-xs font-semibold text-cream">
                          Response from the store
                          {review.reply.repliedAt && (
                            <span className="font-normal text-muted-2">
                              {new Date(review.reply.repliedAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                            </span>
                          )}
                        </p>
                        <p className="mt-1 text-sm leading-relaxed text-muted">{review.reply.text}</p>
                      </div>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-5">
            <ReviewForm product={product} />
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="mk-sec" aria-labelledby="product-faq-heading">
        <div className="wrap">
          <SectionHeading title="Good to know" id="product-faq-heading" />
          <Faq items={faqItems(config)} />
        </div>
      </section>
    </>
  );
}
