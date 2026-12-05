import { Skeleton } from "@/components/ui/Skeleton";

/**
 * Product loading shell (Phase B): breadcrumb, gallery and buy
 * panel as skeletons in the real layout's boxes.
 */
export default function ProductLoading() {
  return (
    <div className="wrap pt-8 lg:pt-12" aria-busy="true" aria-label="Loading the product">
      <Skeleton width={260} height={13} radius={6} />
      <div className="mt-6 grid gap-10 lg:mt-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <Skeleton height={420} radius={20} />
          <div className="mt-3 flex gap-2.5">
            <Skeleton width={76} height={76} radius={14} />
            <Skeleton width={76} height={76} radius={14} />
            <Skeleton width={76} height={76} radius={14} />
          </div>
        </div>
        <div>
          <Skeleton width={110} height={12} radius={6} />
          <Skeleton width="80%" height={34} radius={10} className="mt-3" />
          <Skeleton width={190} height={28} radius={8} className="mt-6" />
          <Skeleton width="70%" height={14} radius={7} className="mt-4" />
          <Skeleton width={240} height={46} radius={999} className="mt-6" />
          <Skeleton height={48} radius={10} className="mt-8" />
        </div>
      </div>
    </div>
  );
}
