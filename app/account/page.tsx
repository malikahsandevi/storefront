"use client";

// My Profile (2026-12-11 redesign): hero band, Profile Information
// card with real stats, Recent Orders table, Default Address +
// Payment Methods summary cards, Account Settings quick links and
// My Reviews — reference layout, site theme, real data only.

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  apiCall,
  ApiError,
  formatMoney,
  type MyOrder,
  type MyReview,
} from "@/lib/api";
import { useShop } from "@/lib/store";
import { useAccount } from "@/components/account/AccountShell";
import {
  AccountCard,
  AvatarCircle,
  CardHead,
  EmptyState,
  PillButton,
  PillLink,
  StatusPill,
  formatDate,
} from "@/components/account/ui";
import { EditProfileModal } from "@/components/account/popups";
import RatingStars from "@/components/RatingStars";
import {
  IconArrow,
  IconBag,
  IconBox,
  IconCamera,
  IconCash,
  IconCheck,
  IconHeart,
  IconLock,
  IconPin,
  IconShield,
  IconSupport,
  IconUser,
} from "@/components/icons";

interface SavedCard {
  _id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
  holderName: string;
  isDefault: boolean;
}

export default function MyProfilePage() {
  const { user, expireSession } = useShop();
  const { profile, stats, config, currency } = useAccount();
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [reviews, setReviews] = useState<MyReview[] | null>(null);
  const [cards, setCards] = useState<SavedCard[] | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    const guard = (err: unknown) => {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        return true;
      }
      return false;
    };
    apiCall<MyOrder[]>("GET", "/api/storefront/me/orders", undefined, user.token)
      .then(setOrders)
      .catch((err) => {
        if (!guard(err)) setOrders([]);
      });
    apiCall<MyReview[]>("GET", "/api/storefront/me/reviews", undefined, user.token)
      .then(setReviews)
      .catch((err) => {
        if (!guard(err)) setReviews([]);
      });
    apiCall<{ cards: SavedCard[] }>("GET", "/api/storefront/me/cards", undefined, user.token)
      .then((data) => setCards(data.cards || []))
      .catch(() => setCards([]));
  }, [user, expireSession]);

  if (!profile) {
    return <p className="py-10 text-muted">Loading your profile…</p>;
  }

  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || profile.email;
  const defaultAddress =
    profile.addresses.find((a) => a.isDefault) || profile.addresses[0];
  const defaultCard = cards?.find((c) => c.isDefault) || cards?.[0];
  const recentOrders = orders ? orders.slice(0, 5) : null;
  const myReviews = reviews ? reviews.slice(0, 6) : null;
  const storeName = config?.storeName || "our store";

  return (
    <div className="space-y-6">
      {/* ── Hero band ─────────────────────────────────────── */}
      <div className="acct-hero">
        <div className="relative z-10 max-w-xl">
          <p className="text-[12px] font-semibold uppercase tracking-[0.18em] text-white/80">
            — Your Account
          </p>
          <h1 className="mt-3 font-display text-[34px] font-bold leading-tight md:text-[40px]">
            Manage Your Profile
            <span className="block">&amp; Enjoy a Better Shopping Experience</span>
          </h1>
          <p className="mt-3 text-[15px] text-white/85">
            Track orders, manage addresses, and more — all in one place at {storeName}.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[var(--sf-primary-dark)]"
          >
            Start Shopping <IconArrow className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* ── Profile Information ───────────────────────────── */}
      <AccountCard>
        <CardHead
          icon={<IconUser />}
          title="Profile Information"
          subtitle="Keep your information up to date"
          action={
            <PillButton solid onClick={() => setEditOpen(true)}>
              Edit Profile
            </PillButton>
          }
        />
        <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-6">
          <span className="relative flex-none">
            <AvatarCircle name={fullName} avatar={profile.avatar} size={110} />
            <button
              type="button"
              aria-label="Change photo"
              title="Change photo"
              onClick={() => setEditOpen(true)}
              className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sf-primary)] text-white shadow-lg"
            >
              <IconCamera className="h-4 w-4" />
            </button>
          </span>
          <div className="min-w-[200px]">
            <p className="flex flex-wrap items-center gap-2 font-display text-[24px] font-semibold text-cream">
              {fullName}
              <span
                title="Verified account"
                className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0d9488] text-white"
              >
                <IconCheck className="h-3.5 w-3.5" />
              </span>
            </p>
            <p className="mt-0.5 text-sm text-muted">{profile.email}</p>
            {stats?.tier && <span className="acct-tier mt-2.5">★ {stats.tier}</span>}
            {stats?.memberSince && (
              <p className="mt-2 text-[13px] text-muted-2">
                Member since {formatDate(stats.memberSince)}
              </p>
            )}
          </div>
          <dl className="ml-auto grid grid-cols-3 gap-x-8 gap-y-4">
            <div>
              <dd className="flex items-center gap-2 font-display text-[26px] font-bold text-cream">
                <IconBag className="h-6 w-6 text-[var(--sf-primary)]" />
                {stats ? stats.totalOrders : "—"}
              </dd>
              <dt className="mt-1 text-[12.5px] text-muted">Total Orders</dt>
            </div>
            <div>
              <dd className="flex items-center gap-2 font-display text-[26px] font-bold text-cream">
                <IconHeart className="h-6 w-6 text-[var(--sf-primary)]" />
                {stats ? stats.wishlistItems : "—"}
              </dd>
              <dt className="mt-1 text-[12.5px] text-muted">Wishlist Items</dt>
            </div>
            <div>
              <dd className="flex items-center gap-2 font-display text-[26px] font-bold text-cream">
                <span aria-hidden className="text-[24px] leading-none text-[#f59e0b]">★</span>
                {stats
                  ? stats.rating !== null
                    ? stats.rating.toFixed(1)
                    : stats.reviewCount
                  : "—"}
              </dd>
              <dt className="mt-1 text-[12.5px] text-muted">
                {stats && stats.rating === null ? "Reviews Written" : "Customer Rating"}
              </dt>
            </div>
          </dl>
        </div>
      </AccountCard>

      {/* ── Recent Orders ─────────────────────────────────── */}
      <AccountCard>
        <CardHead
          icon={<IconBox />}
          title="Recent Orders"
          subtitle="View and track your recent orders"
          action={
            <PillLink href="/account/orders">
              View All Orders <IconArrow className="h-4 w-4" />
            </PillLink>
          }
        />
        {recentOrders === null && <p className="mt-6 text-muted">Loading your orders…</p>}
        {recentOrders !== null && recentOrders.length === 0 && (
          <EmptyState
            title="No orders yet."
            text="When you place an order it will appear here."
            actionHref="/shop"
            actionLabel="Start Shopping"
          />
        )}
        {recentOrders !== null && recentOrders.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="acct-table min-w-[560px]">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order._id}>
                    <td className="font-display font-semibold text-cream">
                      {order.orderNumber}
                    </td>
                    <td className="text-muted">{formatDate(order.createdAt)}</td>
                    <td className="font-display font-semibold text-cream">
                      {formatMoney(order.total, currency)}
                    </td>
                    <td>
                      <StatusPill status={order.status} />
                    </td>
                    <td className="text-right">
                      <PillLink href={`/account/orders/${order._id}`}>
                        View Details <IconArrow className="h-3.5 w-3.5" />
                      </PillLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AccountCard>

      {/* ── Default Address + Payment Methods ─────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AccountCard>
          <CardHead
            icon={<IconPin />}
            title="Default Address"
            subtitle="Your main shipping address"
            action={
              <PillLink href="/account/addresses">
                Manage Addresses <IconArrow className="h-4 w-4" />
              </PillLink>
            }
          />
          {defaultAddress ? (
            <div className="mt-5 flex items-start gap-4">
              <span className="acct-icon-badge acct-icon-badge--teal">
                <IconPin />
              </span>
              <div className="min-w-0">
                <p className="font-medium leading-snug text-cream">{defaultAddress.street}</p>
                <p className="mt-0.5 text-sm text-muted">
                  {[defaultAddress.city, defaultAddress.state, defaultAddress.zipCode]
                    .filter(Boolean)
                    .join(", ")}
                  {defaultAddress.country ? `, ${defaultAddress.country}` : ""}
                </p>
                {defaultAddress.isDefault && (
                  <span className="acct-tier mt-2.5">Default</span>
                )}
              </div>
            </div>
          ) : (
            <EmptyState
              title="No saved address yet."
              text="Add an address to check out faster next time."
              actionHref="/account/addresses"
              actionLabel="Add Address"
            />
          )}
        </AccountCard>

        <AccountCard>
          <CardHead
            icon={<IconCash />}
            title="Payment Methods"
            subtitle="Your saved payment methods"
            action={
              <PillLink href="/account/payment-methods">
                Manage Payment <IconArrow className="h-4 w-4" />
              </PillLink>
            }
          />
          {cards === null && <p className="mt-6 text-muted">Loading…</p>}
          {cards !== null && !defaultCard && (
            <EmptyState
              title="No saved cards yet."
              text="Save a card reference for faster checkout. We never store your full card number."
              actionHref="/account/payment-methods"
              actionLabel="Add Card"
            />
          )}
          {defaultCard && (
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <span
                className="flex h-[52px] w-[84px] flex-none flex-col justify-between rounded-xl p-2.5 text-white"
                style={{
                  background:
                    "linear-gradient(135deg, var(--sf-primary-dark), var(--sf-primary) 65%, #0d9488 140%)",
                }}
                aria-hidden
              >
                <span className="text-[10px] font-semibold uppercase tracking-wider">
                  {defaultCard.brand}
                </span>
                <span className="font-mono text-[12px] tracking-wider">
                  •••• {defaultCard.last4}
                </span>
              </span>
              <div>
                <p className="font-display font-semibold text-cream">
                  {defaultCard.brand} •••• {defaultCard.last4}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  Expires {String(defaultCard.expMonth).padStart(2, "0")}/
                  {defaultCard.expYear}
                  {defaultCard.isDefault ? " · Default" : ""}
                </p>
              </div>
            </div>
          )}
        </AccountCard>
      </div>

      {/* ── Account Settings quick links ──────────────────── */}
      <AccountCard>
        <CardHead
          icon={<IconShield />}
          title="Account Settings"
          subtitle="Manage your account preferences"
        />
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/account/settings#password", label: "Change Password", icon: IconLock },
            { href: "/account/settings#notifications", label: "Notifications", icon: IconSupport },
            { href: "/account/settings#privacy", label: "Privacy Settings", icon: IconShield },
            { href: "/account/settings#delete", label: "Delete Account", icon: IconBox },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3.5 text-[14.5px] font-medium text-cream transition hover:border-[var(--sf-primary)]"
              >
                <Icon className="h-5 w-5 flex-none text-[var(--sf-primary)]" />
                <span className="flex-1">{item.label}</span>
                <IconArrow className="h-4 w-4 text-muted" />
              </Link>
            );
          })}
        </div>
      </AccountCard>

      {/* ── My Reviews ────────────────────────────────────── */}
      <AccountCard>
        <CardHead
          icon={<IconHeart />}
          title="My Reviews"
          subtitle="Reviews you have written"
        />
        {myReviews === null && <p className="mt-6 text-muted">Loading your reviews…</p>}
        {myReviews !== null && myReviews.length === 0 && (
          <p className="mt-5 text-[15px] text-muted">No reviews yet.</p>
        )}
        {myReviews !== null && myReviews.length > 0 && (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {myReviews.map((review) => (
              <article
                key={review._id}
                className="flex gap-4 rounded-2xl border border-line p-4"
              >
                {review.product.image ? (
                  <Link
                    href={`/product/${review.product.slug}`}
                    className="flex-none"
                    aria-label={review.product.name}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={review.product.image}
                      alt=""
                      loading="lazy"
                      className="h-20 w-20 rounded-xl object-cover"
                    />
                  </Link>
                ) : (
                  <span className="flex h-20 w-20 flex-none items-center justify-center rounded-xl bg-primary/15 font-display text-xl text-primary">
                    {review.product.name.charAt(0) || "?"}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <Link
                      href={`/product/${review.product.slug}`}
                      className="font-display text-[15px] font-semibold leading-snug text-cream transition hover:text-primary"
                    >
                      {review.product.name}
                    </Link>
                    <RatingStars rating={review.rating} className="text-[13px] text-[#f59e0b]" />
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                    {review.content}
                  </p>
                  {review.status !== "approved" && (
                    <p
                      className={`mt-1.5 text-[11.5px] font-medium ${
                        review.status === "rejected" ? "text-danger" : "text-primary"
                      }`}
                    >
                      {review.status === "rejected" ? "Not approved" : "Pending approval"}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </AccountCard>

      {editOpen && <EditProfileModal onClose={() => setEditOpen(false)} />}
    </div>
  );
}
