"use client";

import { useState } from "react";
import Link from "next/link";
import type { CatalogProduct } from "@/lib/api";
import { useShop } from "@/lib/store";
import { useCartUI } from "./CartDrawer";
import { IconArrow, IconBox, IconCheck, IconHeart } from "./icons";
import { useRouter } from "next/navigation";

/**
 * The card and buy-box actions. Same wiring as before (the shop
 * store's addToCart / toggleWishlist); a successful add opens
 * the cart drawer, like hodl's mini-cart. Phase B restyled the
 * surfaces: the add button is the Marketplace `.madd` (solid
 * primary, 10px radius) and the wishlist toggle is the white
 * disc with the SVG heart.
 */
export function AddToCartButton({
  product,
  quantity = 1,
  variant,
  className = "",
  label = "Add to Cart",
}: {
  product: CatalogProduct;
  quantity?: number;
  variant?: string;
  className?: string;
  label?: string;
}) {
  const { addToCart } = useShop();
  const { setOpen } = useCartUI();
  const [added, setAdded] = useState(false);
  const out = product.stock <= 0;
  // A variant product cannot be quick-added: the combination must be
  // chosen on the product page first (Phase 10), so the button links
  // there instead of adding a combination-less line checkout refuses.
  if ((product.variantItems?.length ?? 0) > 0) {
    return (
      <Link
        href={`/product/${product.slug}`}
        className={`madd ${out ? "madd--off" : ""} ${className}`}
        aria-disabled={out || undefined}
      >
        {out ? "Out of Stock" : "Select Options"}
      </Link>
    );
  }
  return (
    <button
      type="button"
      disabled={out}
      onClick={() => {
        addToCart(product, quantity, variant);
        setAdded(true);
        setTimeout(() => {
          setAdded(false);
          setOpen(true);
        }, 350);
      }}
      className={`madd ${out ? "madd--off" : ""} ${className}`}
    >
      {out ? (
        "Out of Stock"
      ) : added ? (
        <>
          Added <IconCheck />
        </>
      ) : (
        label
      )}
    </button>
  );
}

/** Product-card dual button (Ahsan, 2026-12-12): Add to Cart on
 * the left, Buy Now on the right — same slanted-divider dual
 * shell as the cart drawer, hover expands the side. */
export function DualAddButton({ product, className = "" }: { product: CatalogProduct; className?: string }) {
  const { addToCart } = useShop();
  const { setOpen } = useCartUI();
  const router = useRouter();
  const [side, setSide] = useState<"left" | "right" | null>(null);
  const [added, setAdded] = useState(false);
  const out = product.stock <= 0;
  const hasVariants = (product.variantItems?.length ?? 0) > 0;
  const [armed, setArmed] = useState<"left" | "right" | null>(null);
  const zone = (which: "left" | "right") => ({
    onMouseEnter: () => setSide(which),
    onMouseLeave: () => setSide(null),
    onFocus: () => setSide(which),
    onBlur: () => setSide(null),
  });
  // Touch has no hover: first tap expands the side and shows the full
  // label, second tap on the same side performs the action.
  const touchGate = (which: "left" | "right") => (e: { preventDefault: () => void }) => {
    if (typeof window !== "undefined" && window.matchMedia("(hover: none)").matches && armed !== which) {
      e.preventDefault();
      setArmed(which);
      setSide(which);
      return true;
    }
    return false;
  };
  return (
    <div className={`dualbtn dualbtn--card ${side ? `dualbtn--${side}` : ""} ${className}`}>
      {hasVariants || out ? (
        <Link href={`/product/${product.slug}`} className="dualbtn__zone dualbtn__zone--left" {...zone("left")} onClick={(e) => touchGate("left")(e)}>
          <span className="dualbtn__label">{out ? "Sold Out" : side === "left" ? "Select Options" : "Options"}</span>
          <IconArrow className="dualbtn__icon" />
        </Link>
      ) : (
        <button
          type="button"
          className="dualbtn__zone dualbtn__zone--left"
          {...zone("left")}
          onClick={(e) => {
            if (touchGate("left")(e)) return;
            addToCart(product, 1);
            setAdded(true);
            setTimeout(() => { setAdded(false); setOpen(true); }, 350);
          }}
        >
          <span className="dualbtn__label">{added ? "Added" : side === "left" ? "Add to Cart" : "Add"}</span>
          {added ? <IconCheck className="dualbtn__icon" /> : <IconArrow className="dualbtn__icon" />}
        </button>
      )}
      <span className="dualbtn__divider" aria-hidden />
      {hasVariants || out ? (
        <Link href={`/product/${product.slug}`} className="dualbtn__zone dualbtn__zone--right" {...zone("right")} onClick={(e) => touchGate("right")(e)}>
          <IconBox className="dualbtn__icon" />
          <span className="dualbtn__label">View</span>
        </Link>
      ) : (
        <button
          type="button"
          className="dualbtn__zone dualbtn__zone--right"
          {...zone("right")}
          onClick={(e) => { if (touchGate("right")(e)) return; addToCart(product, 1); router.push("/checkout"); }}
        >
          <IconBox className="dualbtn__icon" />
          <span className="dualbtn__label">Buy Now</span>
        </button>
      )}
    </div>
  );
}

export function WishlistButton({ product, className = "" }: { product: CatalogProduct; className?: string }) {
  const { toggleWishlist, isWishlisted } = useShop();
  const active = isWishlisted(product._id);
  return (
    <button
      type="button"
      onClick={() => toggleWishlist(product)}
      aria-label={active ? "Remove from wishlist" : "Add to wishlist"}
      aria-pressed={active}
      className={`wish-btn ${active ? "is-on" : ""} ${className}`}
    >
      <IconHeart />
    </button>
  );
}
