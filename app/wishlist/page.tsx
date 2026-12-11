import { redirect } from "next/navigation";

/** One wishlist page only (Ahsan 2026-12-12): the account one.
 *  The old standalone /wishlist was a duplicate of
 *  /account/wishlist — it now redirects there. */
export default function WishlistPage() {
  redirect("/account/wishlist");
}
