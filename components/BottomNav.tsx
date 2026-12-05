"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useShop } from "@/lib/store";
import { useCartUI } from "./CartDrawer";
import { IconBag, IconGrid, IconHome, IconSearch, IconUser } from "./icons";

/**
 * The mobile bottom navigation (Phase B layout): Home,
 * Categories, Search, Cart, Account. Categories and Search open
 * the header's own panels (the header listens for the events
 * below — one source of panels, no duplicate markup); Cart
 * opens the cart drawer; Account goes to the account page for a
 * signed-in customer and opens the auth popup otherwise.
 * Hidden from lg up, where the header carries everything.
 */
export default function BottomNav() {
  const pathname = usePathname();
  const { cartCount, user, openAuth } = useShop();
  const { setOpen: setCartOpen } = useCartUI();

  const openHeaderPanel = (event: "mk:open-search" | "mk:open-menu") => {
    window.dispatchEvent(new Event(event));
  };

  return (
    <nav className="mk-bnav" aria-label="Quick navigation">
      <Link href="/" className={`mk-bnav__item${pathname === "/" ? " is-on" : ""}`} aria-current={pathname === "/" ? "page" : undefined}>
        <IconHome />
        Home
      </Link>
      <button type="button" className="mk-bnav__item" onClick={() => openHeaderPanel("mk:open-menu")}>
        <IconGrid />
        Categories
      </button>
      <button type="button" className="mk-bnav__item" onClick={() => openHeaderPanel("mk:open-search")}>
        <IconSearch />
        Search
      </button>
      <button type="button" className="mk-bnav__item" onClick={() => setCartOpen(true)}>
        <IconBag />
        Cart
        {cartCount > 0 && (
          <span key={cartCount} className="mk-bnav__badge" aria-hidden>
            {cartCount}
          </span>
        )}
      </button>
      {user ? (
        <Link
          href="/account"
          className={`mk-bnav__item${pathname.startsWith("/account") ? " is-on" : ""}`}
          aria-current={pathname.startsWith("/account") ? "page" : undefined}
        >
          <IconUser />
          Account
        </Link>
      ) : (
        <button type="button" className="mk-bnav__item" onClick={() => openAuth("login")}>
          <IconUser />
          Account
        </button>
      )}
    </nav>
  );
}
