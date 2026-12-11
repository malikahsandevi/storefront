"use client";

// Account Wishlist (2026-12-11 redesign): the signed-in wishlist
// inside the account shell — move to cart or remove. The public
// /wishlist page stays as it is.

import Link from "next/link";
import { formatMoney } from "@/lib/api";
import { useShop, type ProductLike } from "@/lib/store";
import { useAccount } from "@/components/account/AccountShell";
import {
  AccountCard,
  CardHead,
  EmptyState,
  PillButton,
} from "@/components/account/ui";
import { IconHeart } from "@/components/icons";

export default function AccountWishlistPage() {
  const { wishlist, toggleWishlist, addToCart } = useShop();
  const { currency } = useAccount();

  const likeOf = (entry: (typeof wishlist)[number]): ProductLike => ({
    _id: entry.productId,
    slug: entry.slug,
    name: entry.name,
    image: entry.image,
    price: entry.price,
    comparePrice: entry.comparePrice,
    stock: entry.stock,
  });

  const moveToCart = (entry: (typeof wishlist)[number]) => {
    const like = likeOf(entry);
    addToCart(like);
    toggleWishlist(like);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] font-bold leading-tight text-cream">
          Wishlist
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Products you have saved for later
        </p>
      </div>

      <AccountCard>
        <CardHead
          icon={<IconHeart />}
          title="Saved Items"
          subtitle={`${wishlist.length} item${wishlist.length === 1 ? "" : "s"} saved`}
        />
        {wishlist.length === 0 && (
          <EmptyState
            title="Your wishlist is empty."
            text="Tap the heart on any product and it will be saved here."
            actionHref="/shop"
            actionLabel="Browse Products"
          />
        )}
        {wishlist.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {wishlist.map((entry) => (
              <article
                key={entry.productId}
                className="overflow-hidden rounded-2xl border border-line"
              >
                <Link
                  href={`/product/${entry.slug}`}
                  className="relative block aspect-[4/3]"
                  aria-label={entry.name}
                >
                  {entry.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={entry.image}
                      alt={entry.name}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center bg-soft font-display text-4xl text-primary">
                      {entry.name.charAt(0)}
                    </span>
                  )}
                </Link>
                <div className="p-4">
                  <h3 className="font-display text-[16px] font-medium leading-snug text-cream">
                    <Link href={`/product/${entry.slug}`}>{entry.name}</Link>
                  </h3>
                  <p className="mt-1.5 font-display font-semibold text-cream">
                    {formatMoney(entry.price, currency)}
                    {entry.comparePrice && entry.comparePrice > entry.price && (
                      <s className="ml-2 text-sm font-normal text-muted-2">
                        {formatMoney(entry.comparePrice, currency)}
                      </s>
                    )}
                  </p>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {entry.stock > 0 ? "In stock" : "Out of stock"}
                  </p>
                  <div className="mt-3.5 flex flex-wrap gap-2.5">
                    <PillButton
                      solid
                      onClick={() => moveToCart(entry)}
                      disabled={entry.stock <= 0}
                    >
                      Move to Cart
                    </PillButton>
                    <PillButton danger onClick={() => toggleWishlist(likeOf(entry))}>
                      Remove
                    </PillButton>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </AccountCard>
    </div>
  );
}
