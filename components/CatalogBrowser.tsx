import Link from "next/link";
import CustomSelect from "./CustomSelect";
import FilterBar from "./FilterBar";
import ProductCard from "./ProductCard";
import Button from "./ui/Button";
import Chip from "./ui/Chip";
import EmptyState from "./ui/EmptyState";
import { IconBox, IconSearch } from "./icons";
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

const SORTS: { value: string; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Highest rated" },
  { value: "name", label: "Name A–Z" },
];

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
      <form
        method="get"
        action={basePath}
        className="mk-filters grid gap-4 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_0.7fr_0.7fr_1fr_auto] xl:items-end"
      >
        <div>
          <label htmlFor="f-q" className="flabel">Search</label>
          <div className="mk-fsearch">
            <IconSearch className="mk-fsearch__icon" />
            {filters.brand ? <input type="hidden" name="brand" value={filters.brand} /> : null}
            <input id="f-q" name="q" type="search" defaultValue={filters.q || ""} placeholder="Product name…" className="input mk-fsearch__input" />
          </div>
        </div>
        {!lockedCategory && (
          <div>
            <label htmlFor="f-cat" className="flabel">Category</label>
            <CustomSelect
              id="f-cat"
              name="category"
              defaultValue={filters.category || ""}
              ariaLabel="Category"
              options={[
                { value: "", label: "All categories" },
                ...topCategories.map((category) => ({ value: category.slug, label: category.name })),
              ]}
            />
          </div>
        )}
        <div>
          <label htmlFor="f-min" className="flabel">Min price</label>
          <input id="f-min" name="min" type="number" min="0" step="0.01" defaultValue={filters.min || ""} placeholder="0" className="input" />
        </div>
        <div>
          <label htmlFor="f-max" className="flabel">Max price</label>
          <input id="f-max" name="max" type="number" min="0" step="0.01" defaultValue={filters.max || ""} placeholder="0" className="input" />
        </div>
        <div>
          <label htmlFor="f-sort" className="flabel">Sort by</label>
          <CustomSelect
            id="f-sort"
            name="sort"
            defaultValue={filters.sort || "newest"}
            ariaLabel="Sort by"
            options={SORTS}
          />
        </div>
        <div className="mk-filters__actions flex items-center gap-3">
          <Button type="submit" size="sm">
            Apply Filters
          </Button>
          <Link href={basePath} className="mk-clearlink">
            Clear all filters
          </Link>
        </div>
      </form>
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
              {category.name} · {category.productsCount}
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
              {sub.name} · {sub.productsCount}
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
