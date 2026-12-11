"use client";

// The shopper-side state: session, cart and wishlist. Guests keep
// everything in localStorage; signed-in customers ALSO sync to their
// account on the server (the User record's cart/wishlist), so the
// cart follows them across devices. The server is only ever a mirror
// — checkout always re-prices from the backend.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { apiCall, ApiError, type CatalogProduct, type CustomerProfile, type StoreOffer } from "./api";
import { subscribeCurrency } from "./currency";

export type ProductLike = Pick<
  CatalogProduct,
  "_id" | "slug" | "name" | "image" | "price" | "comparePrice" | "stock"
>;

export interface SessionUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  token: string;
}

/** The auth popup's two faces: sign in, or create an account. */
export type AuthMode = "login" | "register";

export interface CartLine {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  comparePrice: number | null;
  stock: number;
  quantity: number;
  variant?: string;
}

export interface WishlistEntry {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  comparePrice: number | null;
  stock: number;
}

interface ShopState {
  /** Bumps on display-currency change to re-render prices. */
  currencyVersion?: number;
  user: SessionUser | null;
  ready: boolean;
  cart: CartLine[];
  wishlist: WishlistEntry[];
  cartCount: number;
  cartSubtotal: number;
  login: (email: string, password: string) => Promise<"done" | "two-factor">;
  verifyTwoFactor: (code: string) => Promise<void>;
  register: (data: { firstName: string; lastName: string; email: string; password: string }) => Promise<void>;
  /** The welcome coupon granted at signup (coupon distribution):
   *  set by a successful register, shown once as a notice banner,
   *  and also listed in the customer's signed-in offers. */
  welcomeNotice: StoreOffer | null;
  dismissWelcomeNotice: () => void;
  /** Auth popup state: login/signup are a POPUP, not pages — one
   *  modal, two switchable modes. `authNext` is the page a guard
   *  bounced the visitor away from; a successful sign-in inside
   *  the popup lands them back there. */
  authOpen: boolean;
  authMode: AuthMode;
  authNext: string | null;
  openAuth: (mode?: AuthMode, next?: string | null) => void;
  closeAuth: () => void;
  switchAuthMode: (mode: AuthMode) => void;
  logout: () => void;
  /** The stored session turned out to be dead server-side (expired
   *  token, rotated secret, deactivated/role-changed account): drop
   *  it AND the cart/wishlist that were mirrored from that account,
   *  so the whole UI treats the visitor as logged out. */
  expireSession: () => void;
  addToCart: (product: ProductLike, quantity?: number, variant?: string) => void;
  updateQty: (productId: string, variant: string | undefined, quantity: number) => void;
  removeLine: (productId: string, variant?: string) => void;
  clearCart: () => void;
  toggleWishlist: (product: ProductLike) => void;
  isWishlisted: (productId: string) => boolean;
  /** Set when a cart quantity was reduced because other shoppers
   *  hold the remaining stock (cart stock reservation). */
  stockNotice: string | null;
  dismissStockNotice: () => void;
}

const ShopContext = createContext<ShopState | null>(null);

const AUTH_KEY = "sf_auth";
const CART_KEY = "sf_cart";
const WISHLIST_KEY = "sf_wishlist";

function readJSON<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

const lineKey = (productId: string, variant?: string) => `${productId}::${variant || ""}`;

// The account's server-saved lists, in local state shape — shared by
// the sign-in adoption and the stored-session restore so both paths
// merge exactly the same way.
function serverCartLines(profile: CustomerProfile): CartLine[] {
  return (profile.cart || []).map((entry) => {
    // A saved variant line prices/stocks from its combination
    // (Phase 10), exactly like a locally added one.
    const variantItem = entry.variant
      ? (entry.product.variantItems || []).find((item) => item.label === entry.variant)
      : undefined;
    return {
      productId: entry.product._id,
      slug: entry.product.slug,
      name: entry.product.name,
      image: entry.product.image,
      price: variantItem ? variantItem.price : entry.product.price,
      comparePrice: entry.product.comparePrice,
      stock: variantItem ? variantItem.stock : entry.product.stock,
      quantity: entry.quantity,
      variant: entry.variant || undefined,
    };
  });
}

function serverWishlistEntries(profile: CustomerProfile): WishlistEntry[] {
  return (profile.wishlist || []).map((product) => ({
    productId: product._id,
    slug: product.slug,
    name: product.name,
    image: product.image,
    price: product.price,
    comparePrice: product.comparePrice,
    stock: product.stock,
  }));
}

export function ShopProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<WishlistEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [welcomeNotice, setWelcomeNotice] = useState<StoreOffer | null>(null);
  const [stockNotice, setStockNotice] = useState<string | null>(null);
  // Bumped when the display currency changes so every price in
  // the tree re-renders converted (formatMoney reads lib/currency).
  const [currencyVersion, setCurrencyVersion] = useState(0);
  useEffect(
    () => subscribeCurrency(() => setCurrencyVersion((v) => v + 1)),
    [],
  );
  const dismissStockNotice = useCallback(() => setStockNotice(null), []);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authNext, setAuthNext] = useState<string | null>(null);
  const hydrated = useRef(false);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** The token of the session the UI currently believes in. The
   *  load-time validation compares against this (not localStorage,
   *  whose persist effect transiently clears the key on mount). */
  const sessionTokenRef = useRef<string | null>(null);

  // Initial load from localStorage. Cart + wishlist are device
  // state and restore at once; a stored SESSION does not — it is
  // only believed after the backend accepts it (GET /me), because
  // a token can die server-side (30-day expiry, a rotated JWT
  // secret, a deactivated or role-changed account) while the local
  // copy still looks signed in. Until that check settles, `ready`
  // stays false and the UI renders its neutral loading state —
  // never the signed-in shell, never an error. A 401/403 answer
  // means the session is dead: it and the cart/wishlist mirrored
  // from that account are dropped. Any other failure (offline,
  // 5xx) keeps the stored session — a network hiccup must not log
  // the shopper out.
  useEffect(() => {
    const localCart = readJSON<CartLine[]>(CART_KEY) || [];
    const localWishlist = readJSON<WishlistEntry[]>(WISHLIST_KEY) || [];
    setCart(localCart);
    setWishlist(localWishlist);
    hydrated.current = true;
    // Data consistency: cart/wishlist snapshots must never show a
    // stale name/price/image — refresh every line from the server
    // and drop products that no longer exist or are unpublished.
    const revalidateIds = [...new Set([...localCart, ...localWishlist].map((l) => l.productId))];
    if (revalidateIds.length) {
      apiCall<{ products: Array<Record<string, unknown>> }>("POST", "/api/storefront/products/lookup", { ids: revalidateIds })
        .then(({ products }) => {
          const fresh = new Map(products.map((p) => [String(p._id), p]));
          const refresh = <T extends CartLine | WishlistEntry>(line: T): T | null => {
            const p = fresh.get(line.productId);
            if (!p) return null;
            return {
              ...line,
              slug: String(p.slug || line.slug),
              name: String(p.name || line.name),
              image: String(p.image || line.image),
              price: Number(p.price ?? line.price),
              comparePrice: (p.comparePrice as number | null) ?? null,
              stock: Number(p.stock ?? line.stock),
            };
          };
          setCart((prev) => prev.map(refresh).filter(Boolean) as CartLine[]);
          setWishlist((prev) => prev.map(refresh).filter(Boolean) as WishlistEntry[]);
        })
        .catch(() => { /* offline: keep snapshots, checkout re-prices */ });
    }
    const stored = readJSON<SessionUser>(AUTH_KEY);
    if (!stored?.token) {
      setReady(true);
      return;
    }
    sessionTokenRef.current = stored.token;
    let cancelled = false;
    // A fresh sign-in mid-check replaces the session; the stale
    // check must not overwrite or clear that newer one.
    const superseded = () => sessionTokenRef.current !== stored.token;
    apiCall<CustomerProfile>("GET", "/api/storefront/me", undefined, stored.token)
      .then((profile) => {
        if (cancelled) return;
        if (!superseded()) {
          const session = {
            ...stored,
            firstName: profile.firstName,
            lastName: profile.lastName,
            email: profile.email,
          };
          // Rewrite the stored copy explicitly: the persist
          // effect cleared the key transiently on mount.
          try {
            localStorage.setItem(AUTH_KEY, JSON.stringify(session));
          } catch {
            /* storage unavailable — the in-memory session stands */
          }
          setUser(session);
          // Adopt the account's server-saved lists the same way a
          // fresh sign-in does (union; this device's entries win a
          // clash). Without this, a returning shopper whose lists
          // live only on the account — another device, cleared
          // storage — would see an empty cart and wishlist on
          // every page, the account page's collection included.
          const mergedCart = new Map(
            serverCartLines(profile).map((line) => [lineKey(line.productId, line.variant), line]),
          );
          for (const line of localCart) mergedCart.set(lineKey(line.productId, line.variant), line);
          const nextCart = [...mergedCart.values()];
          const mergedWishlist = new Map(
            serverWishlistEntries(profile).map((entry) => [entry.productId, entry]),
          );
          for (const entry of localWishlist) mergedWishlist.set(entry.productId, entry);
          const nextWishlist = [...mergedWishlist.values()];
          setCart(nextCart);
          setWishlist(nextWishlist);
          scheduleSync(nextCart, nextWishlist, session);
        }
        setReady(true);
      })
      .catch((err) => {
        if (cancelled) return;
        if (!superseded()) {
          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
            sessionTokenRef.current = null;
            localStorage.removeItem(AUTH_KEY);
            setUser(null);
            setCart([]);
            setWishlist([]);
          } else {
            // Kept session — restore the stored copy the persist
            // effect transiently cleared on mount.
            try {
              localStorage.setItem(AUTH_KEY, JSON.stringify(stored));
            } catch {
              /* storage unavailable — the in-memory session stands */
            }
            setUser(stored);
          }
        }
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (hydrated.current) localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  // Cart stock holds: whenever the cart changes, the backend holds
  // these quantities for this shopper for 30 minutes (refreshed each
  // sync), so two shoppers cannot both take the last piece to
  // checkout. If another shopper already holds part of the stock,
  // the line is reduced to what is actually available and the
  // shopper is told in the cart drawer — never a surprise failure
  // at checkout. Best-effort: a failed sync never breaks shopping.
  useEffect(() => {
    if (!hydrated.current) return;
    const timer = setTimeout(() => {
      let guestId = localStorage.getItem("sf_guest_id");
      if (!guestId) {
        guestId =
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `g-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        localStorage.setItem("sf_guest_id", guestId);
      }
      apiCall<{
        items: Array<{
          productId: string;
          variantLabel: string;
          qty: number;
          grantedQty: number;
          available: number;
        }>;
      }>(
        "POST",
        "/api/storefront/reservations",
        {
          guestId,
          items: cart.map((line) => ({
            productId: line.productId,
            variantLabel: line.variant || "",
            qty: line.quantity,
          })),
        },
        user?.token,
      )
        .then((result) => {
          const reduced = result.items.filter(
            (item) => item.grantedQty < item.qty,
          );
          if (reduced.length === 0) return;
          setCart((current) =>
            current
              .map((line) => {
                const match = reduced.find(
                  (item) =>
                    item.productId === line.productId &&
                    item.variantLabel === (line.variant || ""),
                );
                return match
                  ? { ...line, quantity: match.grantedQty }
                  : line;
              })
              .filter((line) => line.quantity > 0),
          );
          const names = reduced
            .map((item) => {
              const line = cart.find(
                (entry) =>
                  entry.productId === item.productId &&
                  (entry.variant || "") === item.variantLabel,
              );
              return line
                ? item.grantedQty > 0
                  ? `${line.name}: only ${item.grantedQty} available right now, quantity updated.`
                  : `${line.name} is held by another shopper right now and was removed from your cart.`
                : null;
            })
            .filter(Boolean)
            .join(" ");
          if (names) setStockNotice(names);
        })
        .catch(() => {});
    }, 800);
    return () => clearTimeout(timer);
  }, [cart, user]);
  useEffect(() => {
    if (hydrated.current) localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist]);
  useEffect(() => {
    if (hydrated.current) {
      if (user) localStorage.setItem(AUTH_KEY, JSON.stringify(user));
      else localStorage.removeItem(AUTH_KEY);
    }
  }, [user]);

  // Mirror cart + wishlist onto the account (debounced, best-effort:
  // a failed sync never breaks shopping — the local copy stands).
  const scheduleSync = useCallback(
    (nextCart: CartLine[], nextWishlist: WishlistEntry[], session: SessionUser | null) => {
      if (!session) return;
      if (syncTimer.current) clearTimeout(syncTimer.current);
      syncTimer.current = setTimeout(() => {
        apiCall("PUT", "/api/storefront/me/cart", {
          items: nextCart.map((line) => ({
            product: line.productId,
            quantity: line.quantity,
            ...(line.variant ? { variant: line.variant } : {}),
          })),
        }, session.token).catch(() => {});
        apiCall("PUT", "/api/storefront/me/wishlist", {
          productIds: nextWishlist.map((entry) => entry.productId),
        }, session.token).catch(() => {});
      }, 600);
    },
    [],
  );

  // On sign-in: pull the account's saved cart/wishlist and merge with
  // what this device already holds (union; local quantity wins on a
  // clash so the shopper's latest action is what survives).
  const adoptSession = useCallback(
    async (session: SessionUser) => {
      sessionTokenRef.current = session.token;
      setUser(session);
      try {
        const profile = await apiCall<CustomerProfile>("GET", "/api/storefront/me", undefined, session.token);
        const serverCart = serverCartLines(profile);
        const serverWishlist = serverWishlistEntries(profile);
        setCart((local) => {
          const merged = new Map(serverCart.map((line) => [lineKey(line.productId, line.variant), line]));
          for (const line of local) merged.set(lineKey(line.productId, line.variant), line);
          const next = [...merged.values()];
          scheduleSync(next, wishlist, session);
          return next;
        });
        setWishlist((local) => {
          const merged = new Map(serverWishlist.map((entry) => [entry.productId, entry]));
          for (const entry of local) merged.set(entry.productId, entry);
          const next = [...merged.values()];
          scheduleSync(cart, next, session);
          return next;
        });
      } catch {
        // Account read failed — keep the local state as-is.
      }
    },
    [cart, wishlist, scheduleSync],
  );

  const twoFactorTempToken = useRef<string | null>(null);
  const login = useCallback(
    async (email: string, password: string) => {
      const session = await apiCall<
        SessionUser & { twoFactorRequired?: boolean; tempToken?: string }
      >("POST", "/api/storefront/auth/login", { email, password });
      if (session.twoFactorRequired && session.tempToken) {
        twoFactorTempToken.current = session.tempToken;
        return "two-factor" as const;
      }
      await adoptSession(session);
      return "done" as const;
    },
    [adoptSession],
  );

  const verifyTwoFactor = useCallback(
    async (code: string) => {
      const session = await apiCall<SessionUser>(
        "POST",
        "/api/storefront/auth/2fa/verify",
        { tempToken: twoFactorTempToken.current, code },
      );
      twoFactorTempToken.current = null;
      await adoptSession(session);
    },
    [adoptSession],
  );

  const register = useCallback(
    async (data: { firstName: string; lastName: string; email: string; password: string }) => {
      const session = await apiCall<SessionUser & { welcomeCoupon?: StoreOffer | null }>(
        "POST",
        "/api/storefront/auth/register",
        data,
      );
      // Welcome-coupon grant: the register response carries the
      // granted coupon (or null). It becomes the one-time signup
      // notice; the grant itself lives on the account server-side.
      if (session.welcomeCoupon) {
        setWelcomeNotice(session.welcomeCoupon);
        try {
          sessionStorage.setItem("sf-welcome-notice", JSON.stringify(session.welcomeCoupon));
        } catch {
          /* storage unavailable — the in-memory notice still shows */
        }
      }
      await adoptSession(session);
    },
    [adoptSession],
  );

  const dismissWelcomeNotice = useCallback(() => {
    setWelcomeNotice(null);
    try {
      sessionStorage.removeItem("sf-welcome-notice");
    } catch {
      /* nothing to clear */
    }
  }, []);

  const logout = useCallback(() => {
    // End the session server-side too (kills every token for this
    // account); best-effort — local sign-out happens regardless.
    if (user?.token) {
      apiCall("POST", "/api/storefront/auth/logout", {}, user.token).catch(
        () => {},
      );
    }
    sessionTokenRef.current = null;
    setUser(null);
  }, [user]);

  // Auth popup controls. openAuth always starts from a clean
  // destination: callers that bounce a visitor (the account
  // guards) pass where they were headed; every other entry point
  // (header, footer, prompts) passes nothing, so a stale
  // destination can never hijack a later sign-in.
  const openAuth = useCallback((mode: AuthMode = "login", next: string | null = null) => {
    setAuthMode(mode);
    setAuthNext(next);
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    setAuthNext(null);
  }, []);

  // Tab switch inside the popup: the remembered destination
  // survives it — a guard-bounced visitor who picks Sign Up
  // still lands on the page they wanted after registering.
  const switchAuthMode = useCallback((mode: AuthMode) => {
    setAuthMode(mode);
  }, []);

  // Same dead-session treatment as the load-time validation: the
  // session goes, and so does everything mirrored from its account.
  const expireSession = useCallback(() => {
    sessionTokenRef.current = null;
    try {
      localStorage.removeItem(AUTH_KEY);
    } catch {
      /* storage unavailable — the state reset below still applies */
    }
    setUser(null);
    setCart([]);
    setWishlist([]);
  }, []);

  const addToCart = useCallback(
    (product: ProductLike, quantity = 1, variant?: string) => {
      setCart((prev) => {
        const key = lineKey(product._id, variant);
        const existing = prev.find((line) => lineKey(line.productId, line.variant) === key);
        let next: CartLine[];
        if (existing) {
          next = prev.map((line) =>
            lineKey(line.productId, line.variant) === key
              ? { ...line, quantity: Math.min(line.stock || quantity, line.quantity + quantity) }
              : line,
          );
        } else {
          next = [
            ...prev,
            {
              productId: product._id,
              slug: product.slug,
              name: product.name,
              image: product.image,
              price: product.price,
              comparePrice: product.comparePrice,
              stock: product.stock,
              quantity: Math.max(1, Math.min(product.stock || 1, quantity)),
              variant,
            },
          ];
        }
        scheduleSync(next, wishlist, user);
        return next;
      });
    },
    [scheduleSync, user, wishlist],
  );

  const updateQty = useCallback(
    (productId: string, variant: string | undefined, quantity: number) => {
      setCart((prev) => {
        const next = prev
          .map((line) =>
            lineKey(line.productId, line.variant) === lineKey(productId, variant)
              ? { ...line, quantity: Math.max(0, Math.min(line.stock || quantity, quantity)) }
              : line,
          )
          .filter((line) => line.quantity > 0);
        scheduleSync(next, wishlist, user);
        return next;
      });
    },
    [scheduleSync, user, wishlist],
  );

  const removeLine = useCallback(
    (productId: string, variant?: string) => {
      setCart((prev) => {
        const next = prev.filter((line) => lineKey(line.productId, line.variant) !== lineKey(productId, variant));
        scheduleSync(next, wishlist, user);
        return next;
      });
    },
    [scheduleSync, user, wishlist],
  );

  const clearCart = useCallback(() => {
    setCart((prev) => {
      scheduleSync([], wishlist, user);
      return prev.length ? [] : prev;
    });
  }, [scheduleSync, user, wishlist]);

  const toggleWishlist = useCallback(
    (product: ProductLike) => {
      setWishlist((prev) => {
        const exists = prev.some((entry) => entry.productId === product._id);
        const next = exists
          ? prev.filter((entry) => entry.productId !== product._id)
          : [
              ...prev,
              {
                productId: product._id,
                slug: product.slug,
                name: product.name,
                image: product.image,
                price: product.price,
                comparePrice: product.comparePrice,
                stock: product.stock,
              },
            ];
        scheduleSync(cart, next, user);
        return next;
      });
    },
    [cart, scheduleSync, user],
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlist.some((entry) => entry.productId === productId),
    [wishlist],
  );

  const value = useMemo<ShopState>(
    () => ({
      user,
      ready,
      cart,
      wishlist,
      cartCount: cart.reduce((sum, line) => sum + line.quantity, 0),
      cartSubtotal: cart.reduce((sum, line) => sum + line.price * line.quantity, 0),
      login,
      verifyTwoFactor,
      register,
      welcomeNotice,
      dismissWelcomeNotice,
      authOpen,
      authMode,
      authNext,
      openAuth,
      closeAuth,
      switchAuthMode,
      logout,
      expireSession,
      addToCart,
      updateQty,
      removeLine,
      clearCart,
      toggleWishlist,
      isWishlisted,
      stockNotice,
      dismissStockNotice,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      currencyVersion,
    } as ShopState),
    [user, ready, cart, wishlist, login, verifyTwoFactor, register, welcomeNotice, dismissWelcomeNotice, authOpen, authMode, authNext, openAuth, closeAuth, switchAuthMode, logout, expireSession, addToCart, updateQty, removeLine, clearCart, toggleWishlist, isWishlisted, stockNotice, dismissStockNotice, currencyVersion],
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop(): ShopState {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error("useShop must be used inside ShopProvider");
  return ctx;
}
