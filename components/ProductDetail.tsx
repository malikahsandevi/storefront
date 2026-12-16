"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { discountPercent, type CatalogProduct } from "@/lib/api";
import { useShop } from "@/lib/store";
import { useCartUI } from "./CartDrawer";
import Badge from "./ui/Badge";
import Price from "./ui/Price";
import Rating from "./ui/Rating";
import { IconArrow, IconBox, IconCheck, IconHeart } from "./icons";

/**
 * Product media, Phase B (Marketplace): the shot sits in a
 * rounded card panel on the warm soft surface — no glow, no
 * gradient shadow — with the deal-red discount badge over it;
 * thumbnails below ring the active one in the primary and lift
 * on hover, and switching the main image cross-fades it in.
 */
export function ProductGallery({ product }: { product: CatalogProduct }) {
  const images = product.images.length
    ? product.images
    : product.image
      ? [{ url: product.image, alt: product.name, isMain: true }]
      : [];
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const thumbRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const current = images[active] || images[0];
  const discount = discountPercent(product);

  const go = useCallback(
    (next: number, fromThumb = false) => {
      if (images.length < 2) return;
      const target = (next + images.length) % images.length;
      if (target === active) return;
      const gallery = galleryRef.current;
      const thumb = thumbRefs.current[target];
      if (fromThumb && gallery && thumb) {
        // Fly a clone from the small thumbnail box up over the big image.
        const g = gallery.getBoundingClientRect();
        const t = thumb.getBoundingClientRect();
        const clone = document.createElement("img");
        clone.src = images[target].url;
        clone.alt = "";
        Object.assign(clone.style, {
          position: "fixed",
          left: `${t.left}px`,
          top: `${t.top}px`,
          width: `${t.width}px`,
          height: `${t.height}px`,
          objectFit: "cover",
          borderRadius: "14px",
          zIndex: "9999",
          pointerEvents: "none",
          margin: "0",
        });
        document.body.appendChild(clone);
        const anim = clone.animate(
          [
            { left: `${t.left}px`, top: `${t.top}px`, width: `${t.width}px`, height: `${t.height}px`, borderRadius: "14px", opacity: 1 },
            { left: `${g.left}px`, top: `${g.top}px`, width: `${g.width}px`, height: `${g.height}px`, borderRadius: "20px", opacity: 1 },
          ],
          { duration: 550, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        );
        anim.onfinish = () => clone.remove();
      }
      setPrev(active);
      setActive(target);
    },
    [active, images],
  );

  // Auto-change every 4s; pauses on hover/focus and after manual picks
  // the interval simply restarts from the newly shown image.
  useEffect(() => {
    if (images.length < 2 || paused) return;
    timerRef.current = setInterval(() => go(active + 1), 4000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [active, images.length, paused, go]);

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mk-gallery" ref={galleryRef}>
        {prev !== null && images[prev] && prev !== active && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={images[prev].url} alt="" loading="lazy" className="mk-gallery__img mk-gallery__img--under" />
        )}
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={current.url}
            src={current.url}
            alt={current.alt || product.name}
            loading="lazy"
            className="mk-gallery__img"
          />
        ) : (
          <span className="mk-gallery__initial" aria-hidden>
            {product.name.charAt(0)}
          </span>
        )}
        {discount && (
          <Badge tone="discount" className="mk-gallery__off">
            −{discount}%
          </Badge>
        )}
        {images.length > 1 && (
          <>
            <button type="button" className="mk-gallery__nav mk-gallery__nav--prev" aria-label="Previous image" onClick={() => go(active - 1)}>
              ‹
            </button>
            <button type="button" className="mk-gallery__nav mk-gallery__nav--next" aria-label="Next image" onClick={() => go(active + 1)}>
              ›
            </button>
            <span className="mk-gallery__count" aria-hidden>
              {active + 1} / {images.length}
            </span>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="mk-thumbs">
          {images.map((image, i) => (
            <button
              key={`${image.url}-${i}`}
              ref={(el) => {
                thumbRefs.current[i] = el;
              }}
              type="button"
              onClick={() => go(i, true)}
              aria-label={`View image ${i + 1}`}
              aria-pressed={i === active}
              className={`mk-thumb${i === active ? " is-on" : ""}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * The buy box, Phase B (Marketplace): the rating line first
 * (real average + count), the Price primitive at large size,
 * the store's own delivery note, the stock line, variant pills
 * (selected = solid primary), the pill quantity stepper, the
 * dual Add to Cart / Buy Now button (Add pops the cart drawer,
 * Buy goes straight to checkout),
 * and the wishlist pill beside it. All variant/stock/cart logic
 * is the previous build's, unchanged.
 */
export function BuyPanel({
  product,
  currency,
  deliveryNote,
}: {
  product: CatalogProduct;
  currency: string;
  /** The truthful delivery line under the price, computed by the
   *  page from the store's configured shipping methods; absent
   *  (unconfigured) the panel keeps the plain checkout note. */
  deliveryNote?: string | null;
}) {
  const { addToCart, toggleWishlist, isWishlisted } = useShop();
  const { setOpen } = useCartUI();
  const router = useRouter();
  const [dualSide, setDualSide] = useState<"left" | "right" | null>(null);
  const [qty, setQty] = useState(1);
  const [variant, setVariant] = useState<Record<string, string>>({});
  const [added, setAdded] = useState(false);
  const wishlisted = isWishlisted(product._id);

  // Variants (Phase 10): the picker works on the sellable
  // combinations. A full selection matches at most one combination;
  // price and stock follow it. Before that, the price is the derived
  // minimum ("From") and the stock the total. An option is DISABLED
  // (never hidden) when no in-stock combination matches it together
  // with the other current selections.
  const items = product.variantItems || [];
  const hasVariants = items.length > 0;
  const groups = hasVariants ? product.variants : [];
  const selectionComplete =
    hasVariants && groups.every((group) => Boolean(variant[group.name]));
  const matched = selectionComplete
    ? items.find((item) =>
        item.selections.every((s) => variant[s.name] === s.option),
      )
    : undefined;
  const optionDisabled = (groupName: string, option: string) =>
    !items.some(
      (item) =>
        item.stock > 0 &&
        item.selections.every((s) =>
          s.name === groupName
            ? s.option === option
            : !variant[s.name] || s.option === variant[s.name],
        ),
    );
  const displayPrice = matched ? matched.price : product.price;
  const displayStock = matched ? matched.stock : product.stock;
  const out = displayStock <= 0;
  const needsSelection = hasVariants && !matched;
  const addDisabled = out || needsSelection;
  const variantLabel = matched ? matched.label : undefined;

  return (
    <div>
      {product.reviewCount > 0 && (
        <p className="mk-ratingline">
          <Rating rating={product.averageRating} />
          <span>
            {product.averageRating.toFixed(1)} · {product.reviewCount}{" "}
            {product.reviewCount === 1 ? "review" : "reviews"}
          </span>
        </p>
      )}
      <Price
        price={displayPrice}
        comparePrice={product.comparePrice}
        currency={currency}
        size="lg"
        showBadge
        prefix={hasVariants && !matched ? "From" : undefined}
        className={product.reviewCount > 0 ? "mt-3" : ""}
      />
      <p className="mk-delivery">
        {deliveryNote || "Shipping calculated at checkout."}
      </p>
      <p className={`mk-stock ${out ? "mk-stock--out" : "mk-stock--ok"}`}>
        <span aria-hidden className="mk-stock__dot" />
        {out
          ? "Out of stock"
          : matched
            ? `In stock — ${matched.stock} available`
            : `In stock — ${product.stock} available`}
      </p>

      {groups.map((group) => (
        <fieldset key={group.name} className="mt-6">
          <legend className="mk-vlegend">{group.name}</legend>
          <div className="mk-vpills">
            {group.options.map((option) => {
              const selected = variant[group.name] === option;
              const disabled = !selected && optionDisabled(group.name, option);
              return (
                <button
                  key={option}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setVariant((prev) => ({ ...prev, [group.name]: option }));
                    setQty(1);
                  }}
                  aria-pressed={selected}
                  className={`mk-vpill${selected ? " is-on" : ""}`}
                >
                  {option}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div className="buyrow mt-8 flex flex-wrap items-stretch gap-3">
        <div className="stepper mk-stepper">
          <button
            type="button"
            aria-label="Decrease quantity"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
          >
            −
          </button>
          <span aria-live="polite">{qty}</span>
          <button
            type="button"
            aria-label="Increase quantity"
            onClick={() => setQty((q) => Math.min(displayStock || q + 1, q + 1))}
          >
            +
          </button>
        </div>
        <div
          className={`dualbtn dualbtn--buy buyrow__add flex-1${dualSide ? ` dualbtn--${dualSide}` : ""}${addDisabled ? " is-off" : ""}`}
        >
          <button
            type="button"
            disabled={addDisabled}
            className="dualbtn__zone dualbtn__zone--left"
            onMouseEnter={() => setDualSide("left")}
            onMouseLeave={() => setDualSide(null)}
            onFocus={() => setDualSide("left")}
            onBlur={() => setDualSide(null)}
            onClick={() => {
              if (!matched && hasVariants) return;
              addToCart(
                matched
                  ? { ...product, price: matched.price, stock: matched.stock }
                  : product,
                qty,
                variantLabel,
              );
              setAdded(true);
              setTimeout(() => {
                setAdded(false);
                setOpen(true);
              }, 350);
            }}
          >
            <span className="dualbtn__label">
              {out ? "Out of Stock" : needsSelection ? "Select Options" : added ? "Added" : "Add to Cart"}
            </span>
            {added ? <IconCheck className="dualbtn__icon" /> : <IconArrow className="dualbtn__icon" />}
          </button>
          <span className="dualbtn__divider" aria-hidden />
          <button
            type="button"
            disabled={addDisabled}
            className="dualbtn__zone dualbtn__zone--right"
            onMouseEnter={() => setDualSide("right")}
            onMouseLeave={() => setDualSide(null)}
            onFocus={() => setDualSide("right")}
            onBlur={() => setDualSide(null)}
            onClick={() => {
              if (!matched && hasVariants) return;
              addToCart(
                matched
                  ? { ...product, price: matched.price, stock: matched.stock }
                  : product,
                qty,
                variantLabel,
              );
              router.push("/checkout");
            }}
          >
            <IconBox className="dualbtn__icon" />
            <span className="dualbtn__label">Buy Now</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-pressed={wishlisted}
          className="mk-wish buyrow__wish"
        >
          <IconHeart />
          {wishlisted ? "Wishlisted" : "Wishlist"}
        </button>
      </div>
    </div>
  );
}
