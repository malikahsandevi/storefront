import { ProductCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

/**
 * Shop loading shell (Phase B): the page head, facet panel and
 * card grid as skeletons in the exact boxes the real content
 * takes, so the swap-in never shifts the layout.
 */
export default function ShopLoading() {
  return (
    <div className="wrap" aria-busy="true" aria-label="Loading the catalog">
      <div className="mk-phead">
        <Skeleton width={80} height={12} radius={6} />
        <Skeleton width={180} height={38} radius={10} className="mt-3" />
        <Skeleton width={320} height={14} radius={7} className="mt-4" />
      </div>
      <Skeleton height={118} radius={16} className="mt-6 lg:mt-8" />
      <div className="mk-grid mt-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
