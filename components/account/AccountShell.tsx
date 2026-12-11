"use client";

// The customer account shell (2026-12-11 redesign): left sidebar
// card (avatar, name, email, real membership tier, section nav,
// Log Out) + promo/help card, with every account page rendering in
// the main column. Reference layout in the site's own theme tokens.
// The shell owns the auth guard and the shared account data
// (profile, stats, store config, offers) so each tab page only
// fetches what is specific to it. Nothing here is invented: the
// tier and counts come from GET /me/stats, the promo card shows a
// real offer only when one exists, otherwise real contact details.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  apiCall,
  ApiError,
  formatMoney,
  whatsAppUrl,
  type CustomerProfile,
  type StoreConfig,
  type StoreOffer,
} from "@/lib/api";
import { useShop } from "@/lib/store";
import Loader from "@/components/Loader";
import { IconArrow } from "@/components/icons";
import { AvatarCircle } from "./ui";
import {
  IconBox,
  IconCash,
  IconGrid,
  IconHeart,
  IconPin,
  IconReturns,
  IconSupport,
  IconUser,
} from "@/components/icons";

export interface AccountStats {
  totalOrders: number;
  wishlistItems: number;
  rating: number | null;
  reviewCount: number;
  tier: string;
  memberSince: string;
  passwordChangedAt: string | null;
  twoFactorEnabled: boolean;
  notificationPrefs: {
    orderUpdates: boolean;
    specialOffers: boolean;
    productUpdates: boolean;
  };
}

interface AccountData {
  profile: CustomerProfile | null;
  stats: AccountStats | null;
  config: StoreConfig | null;
  currency: string;
  offers: StoreOffer[];
  setProfile: (profile: CustomerProfile) => void;
  refreshStats: () => void;
}

const AccountContext = createContext<AccountData>({
  profile: null,
  stats: null,
  config: null,
  currency: "PKR",
  offers: [],
  setProfile: () => {},
  refreshStats: () => {},
});

export function useAccount(): AccountData {
  return useContext(AccountContext);
}

const NAV = [
  { href: "/account", label: "My Profile", icon: IconUser, exact: true },
  { href: "/account/orders", label: "My Orders", icon: IconBox },
  { href: "/account/wishlist", label: "Wishlist", icon: IconHeart },
  { href: "/account/addresses", label: "Addresses", icon: IconPin },
  { href: "/account/payment-methods", label: "Payment Methods", icon: IconCash },
  { href: "/account/returns", label: "Returns & Refunds", icon: IconReturns },
  { href: "/account/settings", label: "Account Settings", icon: IconGrid },
  { href: "/account/help", label: "Help & Support", icon: IconSupport },
];

export default function AccountShell({ children }: { children: ReactNode }) {
  const { user, ready, logout, expireSession, openAuth } = useShop();
  const router = useRouter();
  const pathname = usePathname() || "/account";

  // Every account page starts at the top (Ahsan 2026-12-12:
  // sidebar page change used to land scrolled down).
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [stats, setStats] = useState<AccountStats | null>(null);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [offers, setOffers] = useState<StoreOffer[]>([]);
  const [error, setError] = useState("");

  // No valid session: home with the sign-in POPUP open (there is
  // no login page), remembering this page so a successful sign-in
  // lands the visitor right back here — the account area's
  // existing guard behaviour.
  useEffect(() => {
    if (ready && !user) {
      openAuth("login", pathname);
      router.replace("/");
    }
  }, [ready, user, openAuth, router, pathname]);

  const refreshStats = useCallback(() => {
    if (!user) return;
    apiCall<AccountStats>("GET", "/api/storefront/me/stats", undefined, user.token)
      .then(setStats)
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    apiCall<StoreConfig>("GET", "/api/storefront/config")
      .then(setConfig)
      .catch(() => {});
    if (!user) return;
    const guard = (err: unknown) => {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        return true;
      }
      return false;
    };
    apiCall<CustomerProfile>("GET", "/api/storefront/me", undefined, user.token)
      .then(setProfile)
      .catch((err) => {
        if (!guard(err)) setError("Could not load your profile.");
      });
    refreshStats();
    apiCall<{ offers: StoreOffer[] }>(
      "GET",
      "/api/storefront/me/offers",
      undefined,
      user.token,
    )
      .then((data) => setOffers(data.offers || []))
      .catch(() => {});
  }, [user, expireSession, refreshStats]);

  if (!ready) {
    return <div className="wrap py-16"><Loader label="Loading your account" /></div>;
  }
  if (!user) {
    return <p className="wrap py-16 text-center text-muted">Opening sign in…</p>;
  }

  const fullName = profile
    ? `${profile.firstName} ${profile.lastName}`.trim() || profile.email
    : `${user.firstName} ${user.lastName}`.trim() || user.email;
  const currency = config?.currency || "PKR";
  const offer = offers[0];
  const whatsapp = config ? whatsAppUrl(config.whatsapp || config.phone) : null;

  const offerText = offer
    ? offer.discountType === "free_shipping"
      ? "Free shipping"
      : offer.discountType === "percentage"
        ? `${offer.discountValue}% off`
        : `${formatMoney(offer.discountValue, currency)} off`
    : "";

  return (
    <AccountContext.Provider
      value={{ profile, stats, config, currency, offers, setProfile, refreshStats }}
    >
      <div className="wrap mk-scope py-8 md:py-12">
        {pathname === "/account" && (
          <div className="acct-hero mb-6">
            <div className="relative z-10 max-w-xl">
              <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-white/80">
                — Your Account
              </p>
              <h1 className="mt-3 font-display text-[34px] font-bold leading-tight md:text-[40px]">
                Manage Your Profile
                <span className="block">&amp; Enjoy a Better Shopping Experience</span>
              </h1>
              <p className="mt-3 text-[15px] text-white/85">
                Track orders, manage addresses, and more — all in one place at{" "}
                {config?.storeName || "our store"}.
              </p>
              <Link
                href="/shop"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[var(--sf-primary-dark)]"
              >
                Start Shopping <IconArrow className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
        <div className="acct-layout">
          <aside className="acct-sidebar">
            <div className="acct-card">
              <div className="flex flex-col items-center gap-3 text-center">
                <span className="relative flex-none">
                  <AvatarCircle name={fullName} avatar={profile?.avatar} size={72} />
                  <span
                    aria-hidden
                    title="Signed in"
                    className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-white bg-[#22c55e]"
                  />
                </span>
                <div className="min-w-0 max-w-full">
                  <p className="truncate font-display text-[19px] font-semibold text-cream">
                    {fullName}
                  </p>
                  <p className="truncate text-[13.5px] text-muted">
                    {profile?.email || user.email}
                  </p>
                  {stats?.tier && (
                    <span className="acct-tier mt-2.5">★ {stats.tier}</span>
                  )}
                </div>
              </div>

              <nav className="acct-nav" aria-label="Account">
                {NAV.map((item) => {
                  const active = item.exact
                    ? pathname === item.href
                    : pathname.startsWith(item.href);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      data-active={active}
                      aria-current={active ? "page" : undefined}
                      className="acct-nav__item"
                    >
                      <Icon />
                      {item.label}
                    </Link>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                  className="acct-nav__item acct-nav__item--danger text-left"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
                    <path d="m10 8-4 4 4 4" />
                    <path d="M6 12h11" />
                  </svg>
                  Log Out
                </button>
              </nav>
            </div>

            {offer ? (
              <div
                className="acct-card text-white"
                style={{
                  background:
                    "linear-gradient(135deg, var(--sf-primary-dark), var(--sf-primary) 60%, #0d9488 135%)",
                  borderColor: "transparent",
                }}
              >
                <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-white/80">
                  {offer.welcome ? "Welcome offer" : "Special offer"}
                </p>
                <p className="mt-2 font-display text-[24px] font-bold leading-tight">
                  Get {offerText}
                </p>
                {offer.description && (
                  <p className="mt-1 text-sm text-white/85">{offer.description}</p>
                )}
                <p className="mt-3 inline-block rounded-lg bg-white/15 px-3 py-1.5 font-mono text-sm font-semibold tracking-wider">
                  {offer.code}
                </p>
                <div className="mt-4">
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[var(--sf-primary-dark)]"
                  >
                    Shop Now →
                  </Link>
                </div>
              </div>
            ) : (
              <div className="acct-card">
                <p className="font-display text-[17px] font-semibold text-cream">
                  Need Help?
                </p>
                <p className="mt-1 text-sm text-muted">
                  Questions about an order, a return or your account — we are here
                  to help.
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {whatsapp && (
                    <a
                      href={whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      className="acct-pill-btn acct-pill-btn--solid"
                    >
                      WhatsApp Us
                    </a>
                  )}
                  {config?.contactEmail && (
                    <a href={`mailto:${config.contactEmail}`} className="acct-pill-btn">
                      Email Us
                    </a>
                  )}
                  <Link href="/account/help" className="acct-pill-btn">
                    Contact Support
                  </Link>
                </div>
              </div>
            )}
          </aside>

          <main className="min-w-0">
            {error && (
              <p className="mb-5 text-sm text-danger" role="alert">
                {error}
              </p>
            )}
            {children}
          </main>
        </div>
      </div>
    </AccountContext.Provider>
  );
}
