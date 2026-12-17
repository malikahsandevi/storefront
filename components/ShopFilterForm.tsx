"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import CustomSelect from "./CustomSelect";
import { IconClose, IconGrid, IconSearch, IconSort } from "./icons";
import type { CatalogFilters } from "./CatalogBrowser";

const SORTS: { value: string; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Highest rated" },
  { value: "name", label: "Name A–Z" },
];

/**
 * Shop filter bar (redesigned 2026-12-17): one clean bar — search
 * first and prominent, then category, a compact price range and
 * sort, each with its icon. No labels stacked above fields, no
 * Apply button: every change applies itself (search/price after a
 * short pause while typing) by pushing the same query params the
 * old GET form used (q/category/brand/min/max/sort), page reset.
 */
export default function ShopFilterForm({
  basePath,
  filters,
  categories,
  lockedCategory,
  activeCount,
}: {
  basePath: string;
  filters: CatalogFilters;
  categories: { slug: string; name: string }[];
  lockedCategory?: string;
  activeCount: number;
}) {
  const router = useRouter();
  const [q, setQ] = useState(filters.q || "");
  const [min, setMin] = useState(filters.min || "");
  const [max, setMax] = useState(filters.max || "");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep fields in step when navigation changes the filters
  // (chip click, clear, back button).
  useEffect(() => { setQ(filters.q || ""); }, [filters.q]);
  useEffect(() => { setMin(filters.min || ""); }, [filters.min]);
  useEffect(() => { setMax(filters.max || ""); }, [filters.max]);

  const apply = (patch: Partial<CatalogFilters>) => {
    const next: CatalogFilters = { ...filters, q, min, max, ...patch };
    const params = new URLSearchParams();
    if (!lockedCategory && next.category) params.set("category", next.category);
    if (next.brand) params.set("brand", next.brand);
    if (next.q?.trim()) params.set("q", next.q.trim());
    if (next.min) params.set("min", next.min);
    if (next.max) params.set("max", next.max);
    if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
  };

  const applySoon = (patch: Partial<CatalogFilters>) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => apply(patch), 550);
  };

  return (
    <form
      className="shopfilters"
      method="get"
      action={basePath}
      onSubmit={(e) => { e.preventDefault(); apply({}); }}
    >
      {filters.brand ? <input type="hidden" name="brand" value={filters.brand} /> : null}

      <div className="shopfilters__search">
        <IconSearch className="shopfilters__icon" />
        <input
          name="q"
          type="search"
          value={q}
          onChange={(e) => { setQ(e.target.value); applySoon({ q: e.target.value }); }}
          placeholder="Search products…"
          aria-label="Search products"
          className="shopfilters__input"
        />
        {q && (
          <button
            type="button"
            className="shopfilters__clearfield"
            aria-label="Clear search"
            onClick={() => { setQ(""); apply({ q: "" }); }}
          >
            <IconClose />
          </button>
        )}
      </div>

      {!lockedCategory && (
        <div className="shopfilters__group shopfilters__cat">
          <IconGrid className="shopfilters__icon" />
          <CustomSelect
            name="category"
            value={filters.category || ""}
            ariaLabel="Category"
            onChange={(v) => apply({ category: v || undefined })}
            options={[
              { value: "", label: "All categories" },
              ...categories.map((c) => ({ value: c.slug, label: c.name })),
            ]}
          />
        </div>
      )}

      <div className="shopfilters__group shopfilters__price" role="group" aria-label="Price range">
        <span className="shopfilters__pricelabel" aria-hidden>Price</span>
        <input
          name="min"
          type="number"
          min="0"
          step="0.01"
          value={min}
          onChange={(e) => { setMin(e.target.value); applySoon({ min: e.target.value }); }}
          placeholder="Min"
          aria-label="Minimum price"
          className="shopfilters__priceinput"
        />
        <span className="shopfilters__dash" aria-hidden>–</span>
        <input
          name="max"
          type="number"
          min="0"
          step="0.01"
          value={max}
          onChange={(e) => { setMax(e.target.value); applySoon({ max: e.target.value }); }}
          placeholder="Max"
          aria-label="Maximum price"
          className="shopfilters__priceinput"
        />
      </div>

      <div className="shopfilters__group shopfilters__sort">
        <IconSort className="shopfilters__icon" />
        <CustomSelect
          name="sort"
          value={filters.sort || "newest"}
          ariaLabel="Sort by"
          onChange={(v) => apply({ sort: v })}
          options={SORTS}
        />
      </div>

      {activeCount > 0 && (
        <Link href={basePath} className="shopfilters__clear" scroll={false}>
          <IconClose />
          Clear
        </Link>
      )}
    </form>
  );
}
