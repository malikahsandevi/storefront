import { ProductCardSkeleton, Skeleton } from "@/components/ui/Skeleton";

/**
 * Category loading shell (Phase B): the banner head, facet panel
 * and card grid as skeletons in the real layout's boxes.
 */
export default function CategoryLoading() {
  return (
    <div className="wrap" aria-busy="true" aria-label="Loading the category">
      <Skeleton height={190} radius={20} className="mt-6 lg:mt-8" />
      <Skeleton height={118} radius={16} className="mt-6 lg:mt-8" />
      <div className="mk-grid mt-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
