import Link from "next/link";
import FilterBar from "./FilterBar";
import ShopFilterForm from "./ShopFilterForm";
import ProductCard from "./ProductCard";
import Button from "./ui/Button";
import Chip from "./ui/Chip";
import EmptyState from "./ui/EmptyState";
import { IconBox } from "./icons";
import type { CatalogCategory, CatalogProduct } from "@/lib/api";

export interface CatalogFilters {
  category?: string;
  brand?: string;
  q?: string;
  min?: string;
  max?: string;
  sort?: string;
  page?: number;
}

function pageHref(basePath: string, filters: CatalogFilters, page: number): string {
  const params = new URLSearchParams();
  if (filters.category) params.set("category", filters.category);
  if (filters.brand) params.set("brand", filters.brand);
  if (filters.q) params.set("q", filters.q);
  if (filters.min) params.set("min", filters.min);
  if (filters.max) params.set("max", filters.max);
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/**
 * The collection listing, Phase B (Marketplace): the same facet
 * bar (one card panel, GET form — works without JS and stays
 * crawlable, phone-collapsed by FilterBar) above the shared
 * product grid, category/subcategory chip rows, the result count
 * and pagination. Every filter maps to the same query parameters
 * as before; only the surfaces changed.
 */
export default function CatalogBrowser({
  basePath,
  categories,
  products,
  total,
  page,
  pages,
  filters,
  currency,
  lockedCategory,
  subcategories,
  categoryName,
}: {
  basePath: string;
  categories: CatalogCategory[];
  products: CatalogProduct[];
  total: number;
  page: number;
  pages: number;
  filters: CatalogFilters;
  currency: string;
  lockedCategory?: string;
  /** The locked category's children (category pages): rendered as
   *  a chip row under the facet bar, each linking to its own
   *  category page like the shop's category chips. */
  subcategories?: CatalogCategory[];
  /** The locked category's own name, for the chip row's
   *  "whole category" chip. */
  categoryName?: string;
}) {
  const topCategories = categories.filter((c) => !c.parent);
  const activeCount =
    (filters.q ? 1 : 0) +
    (!lockedCategory && filters.category ? 1 : 0) +
    (filters.brand ? 1 : 0) +
    (filters.min ? 1 : 0) +
    (filters.max ? 1 : 0) +
    (filters.sort && filters.sort !== "newest" ? 1 : 0);

  return (
    <div className="mk-catalog mk-scope">
      <FilterBar activeCount={activeCount}>
      <ShopFilterForm
        basePath={basePath}
        filters={filters}
        categories={topCategories}
        lockedCategory={lockedCategory}
        activeCount={activeCount}
      />
      </FilterBar>

      {!lockedCategory && topCategories.length > 0 && (
        <nav aria-label="Categories" className="mk-chips">
          <span className="mk-chips__label">Categories</span>
          {topCategories.map((category) => (
            <Chip
              key={category._id}
              href={`/category/${category.slug}`}
              selected={filters.category === category.slug}
            >
              {category.name}
            </Chip>
          ))}
        </nav>
      )}

      {lockedCategory && subcategories && subcategories.length > 0 && (
        <nav aria-label="Subcategories" className="mk-chips">
          <span className="mk-chips__label">Subcategories</span>
          <Chip href={basePath} selected>
            {categoryName || "All"}
          </Chip>
          {subcategories.map((sub) => (
            <Chip key={sub._id} href={`/category/${sub.slug}`}>
              {sub.name}
            </Chip>
          ))}
        </nav>
      )}

      <p className="mk-count" role="status">
        {total} {total === 1 ? "product" : "products"}
        {filters.q ? <> for “{filters.q}”</> : null}
      </p>

      {products.length === 0 ? (
        <div className="mt-5">
          <EmptyState
            icon={<IconBox />}
            title="No products match your filters."
            text="Try a different search or clear the filters."
            action={
              <Button href={basePath} size="sm">
                Clear Filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="mk-grid mt-5">
          {products.map((product) => (
            <ProductCard key={product._id} product={product} currency={currency} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <nav className="mk-pager" aria-label="Pagination">
          {page > 1 ? (
            <a className="mk-pager__btn mk-pager__arrow" href={pageHref(basePath, filters, page - 1)} aria-label="Previous page">←</a>
          ) : (
            <span className="mk-pager__btn mk-pager__arrow is-off" aria-hidden>←</span>
          )}
          {Array.from({ length: pages }, (_, i) => i + 1)
            .filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
            .reduce<(number | "…")[]>((acc, n, i, arr) => {
              if (i > 0 && n - (arr[i - 1] as number) > 1) acc.push("…");
              acc.push(n);
              return acc;
            }, [])
            .map((n, i) =>
              n === "…" ? (
                <span key={`gap-${i}`} className="mk-pager__gap" aria-hidden>…</span>
              ) : n === page ? (
                <span key={n} className="mk-pager__btn is-current" aria-current="page">{n}</span>
              ) : (
                <a key={n} className="mk-pager__btn" href={pageHref(basePath, filters, n)}>{n}</a>
              ),
            )}
          {page < pages ? (
            <a className="mk-pager__btn mk-pager__arrow" href={pageHref(basePath, filters, page + 1)} aria-label="Next page">→</a>
          ) : (
            <span className="mk-pager__btn mk-pager__arrow is-off" aria-hidden>→</span>
          )}
        </nav>
      )}
    </div>
  );
}
