import Link from "next/link";
import { discountPercent, type CatalogProduct } from "@/lib/api";
import { AddToCartButton, WishlistButton } from "./buttons";
import Badge from "./ui/Badge";
import Price from "./ui/Price";
import Rating from "./ui/Rating";

/**
 * The Phase B product card (Marketplace): a white panel with a
 * warm hairline — square media (image zooms on hover, the card
 * lifts), the deal-red discount badge, an out-of-stock pill and
 * the white wishlist disc over the media, then category eyebrow,
 * name (two-line clamp), rating stars with the real average and
 * count, the price block and ONE full-width Add to Cart. Only
 * shopping details live on the card (Ahsan, 2026-12-01); brand,
 * SKU and description stay on the product page. `deal` marks the
 * card as part of the deals row, where the discount badge gets
 * the subtle pulse.
 */
export default function ProductCard({
  product,
  currency,
  deal = false,
}: {
  product: CatalogProduct;
  currency: string;
  deal?: boolean;
}) {
  const discount = discountPercent(product);
  const out = product.stock <= 0;

  return (
    <article className="pcard" data-reveal>
      <div className="pcard__media">
        <Link href={`/product/${product.slug}`} aria-label={product.name} className="absolute inset-0 block">
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image} alt={product.images[0]?.alt || product.name} loading="lazy" />
          ) : (
            <span className="pcard__initial" aria-hidden>
              {product.name.charAt(0)}
            </span>
          )}
        </Link>
        {discount && (
          <Badge tone="discount" className={`pcard__off${deal ? " pcard__off--pulse" : ""}`}>
            −{discount}%
          </Badge>
        )}
        {out && <span className="pcard__out">Out of Stock</span>}
        <WishlistButton product={product} className="pcard__wish" />
      </div>

      <div className="pcard__body">
        {product.category && (
          <Link href={`/category/${product.category.slug}`} className="pcard__cat">
            {product.category.name}
          </Link>
        )}
        <h3 className="pcard__name">
          <Link href={`/product/${product.slug}`}>{product.name}</Link>
        </h3>
        {product.reviewCount > 0 ? (
          <p className="pcard__rating">
            <Rating rating={product.averageRating} />
            <span>
              {product.averageRating.toFixed(1)} ({product.reviewCount})
            </span>
          </p>
        ) : (
          <p className="pcard__norev">No reviews yet</p>
        )}
        <Price
          price={product.price}
          comparePrice={product.comparePrice}
          currency={currency}
          prefix={(product.variantItems?.length ?? 0) > 0 ? "From" : undefined}
          className="pcard__price"
        />
        <AddToCartButton product={product} className="pcard__add" />
      </div>
    </article>
  );
}
