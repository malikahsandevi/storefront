import Link from "next/link";

/** 404 in the marketplace language: the numeral in the primary,
 *  a display heading, and the two actions — shop filled, home
 *  ghost. Copy unchanged from the previous build. */
export default function NotFound() {
  return (
    <div className="wrap py-20 text-center md:py-24">
      <p aria-hidden className="mk-errnum">
        404
      </p>
      <h1 className="mk-phead__title mt-4">Page not found</h1>
      <p className="mx-auto mt-3 max-w-md text-muted">
        The page you are looking for does not exist or has moved. Browse the shop instead — everything there is real and in stock.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="uibtn uibtn--primary uibtn--lg">
          Go to Shop
        </Link>
        <Link href="/" className="uibtn uibtn--ghost uibtn--lg">
          Home
        </Link>
      </div>
    </div>
  );
}
