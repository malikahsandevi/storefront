"use client";

import { useState } from "react";
import Link from "next/link";
import type { CatalogProduct } from "@/lib/api";
import { useShop } from "@/lib/store";
import { useCartUI } from "./CartDrawer";
import { IconCheck, IconHeart } from "./icons";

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
