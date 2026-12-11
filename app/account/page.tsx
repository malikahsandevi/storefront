"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  apiCall,
  ApiError,
  formatMoney,
  type CustomerAddress,
  type CustomerProfile,
  type MyOrder,
  type MyReview,
} from "@/lib/api";
import { useShop, type ProductLike } from "@/lib/store";
import { useScrollLock } from "@/lib/useScrollLock";
import AccountAvatar from "@/components/AccountAvatar";
import PasswordInput from "@/components/PasswordInput";
import TwoFactorSection from "@/components/TwoFactorSection";
import ImageCropper from "@/components/ImageCropper";
import RatingStars from "@/components/RatingStars";
import {
  IconArrow,
  IconCamera,
  IconClose,
  IconHeart,
} from "@/components/icons";

const emptyAddress: CustomerAddress = {
  street: "", city: "", state: "", zipCode: "", country: "Pakistan", isDefault: false,
};

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Field label inside the Edit Profile popup's forms. */
const labelCls = "mb-1.5 block text-[13px] font-medium text-muted";

/** A block's heading row: plain title, actions at the right. */
function BlockHead({
  title,
  id,
  children,
}: {
  title: string;
  id: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
      <h2 id={id} className="font-display text-[20px] font-semibold text-cream">
        {title}
      </h2>
      {children}
    </div>
  );
}

/** Order status as coloured TEXT with a small dot (no pill):
 *  green for delivered, red for the cancelled/refunded family,
 *  the palette primary for anything in flight. */
function statusTextCls(status: string) {
  const s = status.toLowerCase();
  if (s.includes("deliver") || s.includes("complete")) return "text-success";
  if (s.includes("cancel") || s.includes("refund") || s.includes("fail"))
    return "text-danger";
  return "text-primary";
}

const textLinkCls =
  "inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-primary";

/** My Account — AHSAN'S OWN BLOCK SPEC, 2026-11-30 00:38 ("asa
 *  karo aik simple page banwo jisme blocks hon…"). Simple and
 *  clean, in the store's palette, no effects:
 *
 *  HEADER — "My Account" + Sign Out, quick links as one small
 *  text row.
 *  BLOCK 1 — one block, two sections: LEFT the profile photo
 *  with its View (eye → the photo fills THIS left section),
 *  Change and Edit actions (both run the 1:1 crop flow); RIGHT
 *  the user details with exactly ONE button, Edit Profile —
 *  which opens ONE popup panel holding all three edit areas
 *  (profile details, the address book, password). No address
 *  button exists anywhere on the page.
 *  BLOCK 2 — a stats strip: Orders / Wishlist / Cart / Reviews
 *  counts, each separated by a VERTICAL LINE.
 *  BLOCK 3 — recent orders as SMALL CARDS.
 *  BLOCK 4 — My Reviews: two cards per row, at most three rows;
 *  product image on the LEFT of each card, the product name,
 *  and the review line in smaller text under the name (data:
 *  GET /api/storefront/me/reviews — the customer's own reviews,
 *  every status).
 *  BLOCK 5 — My Collection (the wishlist).
 *  Nothing invented: no membership pill, no verified badge, no
 *  log-out-everywhere; every number is a real loaded count.
 *
 *  Phase B (Group 4) restyled the SKIN only — the root carries
 *  .mk-scope, so panels/buttons/fields wear the marketplace
 *  layer and status/error text uses the token roles. The blocks,
 *  their order, the fields and the popup above are unchanged. */
export default function AccountPage() {
  const {
    user, ready, logout, expireSession, openAuth,
    wishlist, toggleWishlist, addToCart, cartCount,
  } = useShop();
  const router = useRouter();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [reviews, setReviews] = useState<MyReview[] | null>(null);
  const [currency, setCurrency] = useState("PKR");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  // Photo change: picking a file opens the 1:1 cropper; only its
  // cropped square ever uploads.
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  // True while the profile photo fills Block 1's left section
  // (eye view): the section's action row fades out in sync.
  const [fillActive, setFillActive] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");
  const [photoError, setPhotoError] = useState("");
  // The Edit Profile popup: one panel, three edit areas. Drafts
  // are (re)copied from the profile every time it opens, so
  // closing it (backdrop / Esc / Cancel) discards everything.
  const [editOpen, setEditOpen] = useState(false);
  const [draftFirst, setDraftFirst] = useState("");
  const [draftLast, setDraftLast] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [editError, setEditError] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const [draftAddresses, setDraftAddresses] = useState<CustomerAddress[]>([]);
  const [addrError, setAddrError] = useState("");
  const [addrSaving, setAddrSaving] = useState(false);
  // Which draft address is open in its edit form (null = all rows
  // collapsed to their one-line summaries).
  const [addrEditing, setAddrEditing] = useState<number | null>(null);
  // Password drafts (the popup's third area, its own endpoint).
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwMessage, setPwMessage] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  // No valid session: home with the sign-in POPUP open (there
  // is no login page), remembering this page so a successful
  // sign-in lands the visitor right back here.
  useEffect(() => {
    if (ready && !user) {
      openAuth("login", "/account");
      router.replace("/");
    }
  }, [ready, user, openAuth, router]);

  useEffect(() => {
    if (!user) return;
    const guard = (err: unknown) => {
      // A 401/403 here means the session died after it was
      // restored — that is a sign-out, not a load error: drop
      // the session and the redirect above takes over.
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
    apiCall<{ currency: string }>("GET", "/api/storefront/config")
      .then((config) => setCurrency(config.currency || "PKR"))
      .catch(() => {});
  }, [user, expireSession]);

  // Esc closes the Edit Profile popup (= cancel: drafts drop).
  useEffect(() => {
    if (!editOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEditOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editOpen]);

  // Scroll lock (shared popup rule): the page behind never scrolls
  // while the Edit Profile popup is open — this popup previously
  // had no lock at all. The counted lock also covers the photo
  // cropper stacked above it.
  useScrollLock(editOpen);

  if (!ready) {
    return <p className="wrap py-16 text-center text-muted">Loading…</p>;
  }

  if (!user) {
    return <p className="wrap py-16 text-center text-muted">Opening sign in…</p>;
  }

  const fullName = profile
    ? `${profile.firstName} ${profile.lastName}`.trim() || profile.email
    : "";
  const memberSince = profile
    ? new Date(profile.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long" })
    : "";
  const memberSinceFull = profile
    ? new Date(profile.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";
  const defaultAddress = profile
    ? profile.addresses.find((a) => a.isDefault) || profile.addresses[0]
    : undefined;

  const onPhotoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setPhotoError("");
    setPhotoMessage("");
    if (!AVATAR_TYPES.includes(file.type)) {
      setPhotoError("Use a JPG, PNG or WebP photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Choose a photo of 5 MB or smaller.");
      return;
    }
    // Into the cropper — nothing uploads until its square is confirmed.
    setCropSrc(URL.createObjectURL(file));
  };

  const closeCrop = () => {
    setCropSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  /** The cropper's confirm: upload its 1:1 square (≤512px JPEG —
   *  far under the backend's 2 MB cap). Rejects on failure so the
   *  cropper can show the error and stay open for a retry. */
  const confirmCrop = async (dataUrl: string) => {
    setPhotoBusy(true);
    setPhotoError("");
    setPhotoMessage("");
    try {
      const updated = await apiCall<CustomerProfile>(
        "POST",
        "/api/storefront/me/avatar",
        { dataUrl },
        user.token,
      );
      setProfile(updated);
      setPhotoMessage("Your photo has been updated.");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        throw new Error("Your session has expired. Please sign in again.");
      }
      throw err instanceof Error ? err : new Error("Could not update your photo.");
    } finally {
      setPhotoBusy(false);
    }
  };

  /** Open the Edit Profile popup with fresh drafts of all three
   *  areas (details, address book, password). */
  const openEdit = () => {
    if (!profile) return;
    setDraftFirst(profile.firstName);
    setDraftLast(profile.lastName);
    setDraftPhone(profile.phone);
    setEditError("");
    setDraftAddresses(profile.addresses.map((a) => ({ ...a })));
    setAddrError("");
    setAddrEditing(null);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPwError("");
    setPwMessage("");
    setEditOpen(true);
  };

  const closeEdit = () => setEditOpen(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setEditSaving(true);
    setEditError("");
    try {
      const updated = await apiCall<CustomerProfile>(
        "PUT",
        "/api/storefront/me",
        {
          firstName: draftFirst,
          lastName: draftLast,
          phone: draftPhone,
          addresses: profile.addresses,
        },
        user.token,
      );
      setProfile(updated);
      setEditOpen(false);
      setMessage("Your profile has been saved.");
      setError("");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        return;
      }
      setEditError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setEditSaving(false);
    }
  };

  const updateDraftAddress = (index: number, patch: Partial<CustomerAddress>) =>
    setDraftAddresses((prev) => prev.map((a, i) => (i === index ? { ...a, ...patch } : a)));

  const removeDraftAddress = (index: number) => {
    setDraftAddresses((prev) => prev.filter((_, j) => j !== index));
    setAddrEditing((prev) =>
      prev === null || prev < index ? prev : prev === index ? null : prev - 1,
    );
  };

  const setDefaultAddress = (index: number) =>
    setDraftAddresses((prev) => prev.map((a, j) => ({ ...a, isDefault: j === index })));

  const saveAddresses = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setAddrSaving(true);
    setAddrError("");
    try {
      const updated = await apiCall<CustomerProfile>(
        "PUT",
        "/api/storefront/me",
        {
          firstName: profile.firstName,
          lastName: profile.lastName,
          phone: profile.phone,
          addresses: draftAddresses,
        },
        user.token,
      );
      setProfile(updated);
      setEditOpen(false);
      setAddrEditing(null);
      setMessage("Your addresses have been saved.");
      setError("");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        return;
      }
      setAddrError(err instanceof Error ? err.message : "Could not save your addresses.");
    } finally {
      setAddrSaving(false);
    }
  };

  // Password change is its own form + endpoint: the current
  // password is the credential, so it never rides along with
  // the profile save.
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    setPwMessage("");
    if (newPassword.length < 6) {
      setPwError("The new password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("The two passwords do not match.");
      return;
    }
    setPwSaving(true);
    try {
      const res = await apiCall<{ message: string }>(
        "PUT",
        "/api/storefront/me/password",
        { currentPassword, newPassword },
        user.token,
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwMessage(res.message || "Your password has been changed.");
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        return;
      }
      setPwError(err instanceof Error ? err.message : "Could not change your password.");
    } finally {
      setPwSaving(false);
    }
  };

  const recentOrders = orders ? orders.slice(0, 6) : null;
  const myReviews = reviews ? reviews.slice(0, 6) : null;

  const quickLinks = [
    { href: "/track-order", label: "Track Order" },
    { href: "/account/orders", label: "My Orders" },
    { href: "/wishlist", label: "Wishlist" },
    { href: "/shop", label: "Continue Shopping" },
  ];

  const stats = [
    { key: "orders", label: "Orders", value: orders === null ? "—" : String(orders.length) },
    { key: "wishlist", label: "Wishlist Items", value: String(wishlist.length) },
    { key: "cart", label: "Cart Items", value: String(cartCount) },
    { key: "reviews", label: "Reviews", value: reviews === null ? "—" : String(reviews.length) },
  ];
  // Vertical-line separators between the stats: on mobile the
  // strip is 2×2 (a top hairline starts the second row), on
  // desktop one row of four.
  const statCellCls = [
    "",
    "border-l border-line",
    "border-t border-line md:border-t-0 md:border-l",
    "border-t border-l border-line md:border-t-0",
  ];

  return (
    <div className="wrap mk-scope py-10 md:py-12">
      {error && (
        <p className="text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="text-sm text-success" role="status">
          {message}
        </p>
      )}

      {!profile && !error && <p className="mt-10 text-muted">Loading your profile…</p>}

      {profile && (
        <>
          {/* ── HEADER ─────────────────────────────────────── */}
          <header>
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <h1 className="font-display text-[32px] font-bold leading-tight text-cream">
                My Account
              </h1>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="btn btn--ghost btn--sm"
              >
                Sign Out
              </button>
            </div>
            <nav className="mt-4" aria-label="Account shortcuts">
              <ul className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {quickLinks.map((link, i) => (
                  <li key={link.href} className="flex items-center gap-5">
                    {i > 0 && <span aria-hidden className="hidden h-3 w-px bg-line sm:block" />}
                    <Link href={link.href} className={textLinkCls}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </header>

          {/* ── BLOCK 1: photo (left) + user details (right) ── */}
          <div className="panel panel--pad mt-8">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,340px)_1fr] lg:gap-10">
              {/* LEFT: the profile photo and its own actions —
                  View (the eye on the photo: the photo fills
                  THIS section), Change and Edit (both open the
                  1:1 crop/change flow). */}
              <section data-profile-card aria-label="Your profile" className="relative">
                <div className="relative aspect-[4/5] w-full">
                  <AccountAvatar name={fullName} avatar={profile.avatar} onFillChange={setFillActive} />
                  <button
                    type="button"
                    aria-label="Change photo"
                    title="Change photo"
                    disabled={photoBusy}
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute bottom-3 left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white shadow-lg backdrop-blur-sm transition hover:bg-primary disabled:opacity-60"
                    style={{ visibility: fillActive ? "hidden" : "visible" }}
                  >
                    <IconCamera className="h-[18px] w-[18px]" />
                  </button>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onPhotoPicked}
                    className="hidden"
                    aria-label="Choose a new profile photo"
                  />
                </div>
                <div
                  data-fill-fade
                  className="mt-4 flex flex-wrap items-center gap-3 transition-opacity duration-300"
                  style={{ opacity: fillActive ? 0 : 1, pointerEvents: fillActive ? "none" : "auto" }}
                >
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => photoInputRef.current?.click()}
                    className="btn btn--ghost btn--sm disabled:opacity-60"
                  >
                    {photoBusy ? "Uploading…" : "Change Photo"}
                  </button>
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => photoInputRef.current?.click()}
                    className="btn btn--ghost btn--sm disabled:opacity-60"
                  >
                    Edit Photo
                  </button>
                </div>
                {photoMessage && (
                  <p className="mt-3 text-sm text-success" role="status">
                    {photoMessage}
                  </p>
                )}
                {photoError && (
                  <p className="mt-3 text-sm text-danger" role="alert">
                    {photoError}
                  </p>
                )}
              </section>

              {/* RIGHT: the user details + the page's ONE button,
                  Edit Profile (opens the popup with all three
                  edit areas). No address button anywhere. */}
              <section data-user-details aria-label="User details">
                <h2 className="font-display text-[20px] font-semibold text-cream">User Details</h2>
                <p className="mt-4 font-display text-[26px] font-semibold leading-snug text-cream">
                  {fullName}
                </p>
                <dl className="mt-5 max-w-xl">
                  {[
                    ["Email", profile.email],
                    ["Phone", profile.phone || "Not set"],
                    ["Member since", memberSinceFull],
                    [
                      "Default address",
                      defaultAddress
                        ? `${defaultAddress.street}, ${defaultAddress.city}, ${defaultAddress.country}`
                        : "Not set",
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-baseline justify-between gap-8 border-b border-line py-3.5 last:border-b-0"
                    >
                      <dt className="flex-none text-[13px] text-muted">{label}</dt>
                      <dd className="min-w-0 text-right text-[15px] font-medium leading-snug text-cream">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
                <button type="button" onClick={openEdit} className="btn btn--primary mt-6">
                  Edit Profile
                </button>
              </section>
            </div>
          </div>

          {/* ── BLOCK 2: stats strip, vertical-line separated ── */}
          <div className="panel mt-6" data-stats-strip>
            <dl className="grid grid-cols-2 md:grid-cols-4">
              {stats.map((stat, i) => (
                <div key={stat.key} data-stat={stat.key} className={`px-6 py-5 ${statCellCls[i]}`}>
                  <dd className="font-display text-[30px] font-semibold leading-none text-cream">
                    {stat.value}
                  </dd>
                  <dt className="mt-2 text-[12px] font-medium uppercase tracking-[0.12em] text-muted">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>

          {/* ── BLOCK 3: recent orders as small cards ────────── */}
          <section aria-labelledby="my-orders-h" className="panel panel--pad mt-6" data-orders-block>
            <BlockHead title="Recent Orders" id="my-orders-h">
              <Link href="/account/orders" className={textLinkCls}>
                View All Orders
                <IconArrow className="h-4 w-4" />
              </Link>
            </BlockHead>
            {recentOrders === null && <p className="text-muted">Loading your orders…</p>}
            {recentOrders !== null && recentOrders.length === 0 && (
              <div>
                <p className="font-display text-[18px] font-semibold text-cream">No orders yet.</p>
                <p className="mt-1.5 text-sm text-muted">
                  When you place an order it will appear here.
                </p>
                <Link href="/shop" className="btn btn--primary btn--sm mt-5">
                  Start Shopping
                </Link>
              </div>
            )}
            {recentOrders !== null && recentOrders.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {recentOrders.map((order) => (
                  <article
                    key={order._id}
                    data-order-card
                    className="flex gap-4 rounded-[14px] border border-line p-4"
                  >
                    {order.items[0]?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={order.items[0].image}
                        alt=""
                        loading="lazy"
                        className="h-16 w-16 flex-none rounded-[10px] object-cover"
                      />
                    ) : (
                      <span className="flex h-16 w-16 flex-none items-center justify-center rounded-[10px] bg-primary/15 font-display text-lg text-primary">
                        {(order.items[0]?.name || order.orderNumber).charAt(0)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[15px] font-semibold text-cream">
                        {order.orderNumber}
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-muted">
                        {new Date(order.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                        {" · "}
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} item(s)
                      </p>
                      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span
                          className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${statusTextCls(order.status)}`}
                        >
                          <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
                          {order.status}
                        </span>
                        <span className="font-display text-[15px] font-semibold text-cream">
                          {formatMoney(order.total, currency)}
                        </span>
                      </p>
                      <Link href={`/account/orders/${order._id}`} className={`${textLinkCls} mt-2`}>
                        View Details
                        <IconArrow className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* ── BLOCK 4: my reviews — 2 per row, max 3 rows ──── */}
          <section aria-labelledby="my-reviews-h" className="panel panel--pad mt-6" data-reviews-block>
            <BlockHead title="My Reviews" id="my-reviews-h" />
            {myReviews === null && <p className="text-muted">Loading your reviews…</p>}
            {myReviews !== null && myReviews.length === 0 && (
              <p className="text-[15px] text-muted">No reviews yet</p>
            )}
            {myReviews !== null && myReviews.length > 0 && (
              <div className="grid gap-4 md:grid-cols-2" data-review-grid>
                {myReviews.map((review) => (
                  <article
                    key={review._id}
                    data-review-card
                    className="flex gap-4 rounded-[14px] border border-line p-4"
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
                          className="h-20 w-20 rounded-[10px] object-cover"
                        />
                      </Link>
                    ) : (
                      <span className="flex h-20 w-20 flex-none items-center justify-center rounded-[10px] bg-primary/15 font-display text-xl text-primary">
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
          </section>

          {/* ── BLOCK 5: my collection (the wishlist) ────────── */}
          <section aria-labelledby="my-collection-h" className="panel panel--pad mt-6">
            <BlockHead title="My Collection" id="my-collection-h">
              <Link href="/wishlist" className={textLinkCls}>
                View All Collection
                <IconArrow className="h-4 w-4" />
              </Link>
            </BlockHead>
            {wishlist.length === 0 && (
              <div>
                <p className="font-display text-[18px] font-semibold text-cream">
                  Your collection is empty.
                </p>
                <p className="mt-1.5 text-sm text-muted">
                  Products you save to your wishlist will appear here.
                </p>
                <Link href="/shop" className="btn btn--primary btn--sm mt-5">
                  Browse Products
                </Link>
              </div>
            )}
            {wishlist.length > 0 && (
              <div className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
                {wishlist.map((entry) => {
                  const like: ProductLike = {
                    _id: entry.productId,
                    slug: entry.slug,
                    name: entry.name,
                    image: entry.image,
                    price: entry.price,
                    comparePrice: entry.comparePrice,
                    stock: entry.stock,
                  };
                  return (
                    <article key={entry.productId} className="group">
                      <div className="relative overflow-hidden rounded-[14px]">
                        <Link
                          href={`/product/${entry.slug}`}
                          className="relative block aspect-square"
                          aria-label={entry.name}
                        >
                          {entry.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={entry.image}
                              alt={entry.name}
                              loading="lazy"
                              className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
                            />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center bg-soft font-display text-4xl text-primary">
                              {entry.name.charAt(0)}
                            </span>
                          )}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(like)}
                          aria-label={`Remove ${entry.name} from your collection`}
                          title="Remove from collection"
                          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-primary backdrop-blur-sm transition hover:bg-primary hover:text-white"
                        >
                          <IconHeart className="h-[18px] w-[18px] fill-current" />
                        </button>
                      </div>
                      <h3 className="mt-4 font-display text-[16px] font-medium leading-snug text-cream">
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
                      <button
                        type="button"
                        onClick={() => addToCart(like)}
                        disabled={entry.stock <= 0}
                        aria-label={`Add ${entry.name} to cart`}
                        title={entry.stock <= 0 ? "Out of stock" : "Add to cart"}
                        className={`${textLinkCls} mt-2.5 disabled:opacity-40`}
                      >
                        {entry.stock <= 0 ? "Out of Stock" : "Add to Cart"}
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* ── EDIT PROFILE POPUP: one panel, three areas ───── */}
          {editOpen && (
            <div
              className="auth-root"
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-profile-h"
            >
              <button
                type="button"
                aria-label="Close"
                className="auth__backdrop"
                onClick={closeEdit}
              />
              <div className="auth__card auth__card--wide">
                <div className="auth__head">
                  <div>
                    <h2 id="edit-profile-h" className="auth__title">
                      Edit Profile
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Update your details, addresses and password.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeEdit}
                    aria-label="Close"
                    className="text-muted transition hover:text-cream"
                  >
                    <IconClose className="h-5 w-5" />
                  </button>
                </div>

                {/* Area 1 — profile details */}
                <form id="profile-form" aria-label="Profile details" onSubmit={saveProfile} className="mt-6">
                  <h3 className="font-display text-[17px] font-semibold text-cream">
                    Profile Details
                  </h3>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className={labelCls} htmlFor="ac-first">
                        First name
                      </label>
                      <input
                        id="ac-first"
                        value={draftFirst}
                        onChange={(e) => setDraftFirst(e.target.value)}
                        className="input"
                        autoComplete="given-name"
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="ac-last">
                        Last name
                      </label>
                      <input
                        id="ac-last"
                        value={draftLast}
                        onChange={(e) => setDraftLast(e.target.value)}
                        className="input"
                        autoComplete="family-name"
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="ac-phone">
                        Phone
                      </label>
                      <input
                        id="ac-phone"
                        value={draftPhone}
                        onChange={(e) => setDraftPhone(e.target.value)}
                        className="input"
                        autoComplete="tel"
                      />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="ac-email">
                        Email
                      </label>
                      <input
                        id="ac-email"
                        value={profile.email}
                        disabled
                        className="input cursor-not-allowed opacity-70"
                      />
                      <p className="mt-2 text-xs text-muted-2">
                        Your email is your sign-in and cannot be changed here.
                      </p>
                    </div>
                  </div>
                  <p className="mt-5 text-xs text-muted-2">
                    Member since {memberSinceFull}
                    {" · "}
                    {orders === null
                      ? "Orders placed —"
                      : `${orders.length} order${orders.length === 1 ? "" : "s"} placed`}
                  </p>
                  {editError && (
                    <p className="mt-4 text-sm text-danger" role="alert">
                      {editError}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                    <button type="button" onClick={closeEdit} className="btn btn--ghost btn--sm">
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={editSaving}
                      className="btn btn--primary btn--sm disabled:opacity-60"
                    >
                      {editSaving ? "Saving…" : "Save Changes"}
                    </button>
                  </div>
                </form>

                {/* Area 2 — the address book */}
                <form
                  aria-label="Address book"
                  onSubmit={saveAddresses}
                  className="mt-8 border-t border-line pt-6"
                >
                  <h3 className="font-display text-[17px] font-semibold text-cream">Addresses</h3>
                  {draftAddresses.length === 0 && (
                    <p className="mt-3 text-sm text-muted">
                      No saved addresses yet — add one to check out faster.
                    </p>
                  )}
                  <div className="mt-2 space-y-3">
                    {draftAddresses.map((address, i) =>
                      addrEditing === i ? (
                        <fieldset key={i} className="rounded-[14px] border border-line p-4">
                          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            <div className="sm:col-span-2 lg:col-span-3">
                              <label className={labelCls} htmlFor={`addr-${i}-street`}>
                                Street address
                              </label>
                              <input
                                id={`addr-${i}-street`}
                                value={address.street}
                                onChange={(e) => updateDraftAddress(i, { street: e.target.value })}
                                className="input"
                              />
                            </div>
                            <div>
                              <label className={labelCls} htmlFor={`addr-${i}-city`}>
                                City
                              </label>
                              <input
                                id={`addr-${i}-city`}
                                value={address.city}
                                onChange={(e) => updateDraftAddress(i, { city: e.target.value })}
                                className="input"
                              />
                            </div>
                            <div>
                              <label className={labelCls} htmlFor={`addr-${i}-state`}>
                                State / Province
                              </label>
                              <input
                                id={`addr-${i}-state`}
                                value={address.state}
                                onChange={(e) => updateDraftAddress(i, { state: e.target.value })}
                                className="input"
                              />
                            </div>
                            <div>
                              <label className={labelCls} htmlFor={`addr-${i}-zip`}>
                                ZIP / Postal code
                              </label>
                              <input
                                id={`addr-${i}-zip`}
                                value={address.zipCode}
                                onChange={(e) => updateDraftAddress(i, { zipCode: e.target.value })}
                                className="input"
                              />
                            </div>
                            <div>
                              <label className={labelCls} htmlFor={`addr-${i}-country`}>
                                Country
                              </label>
                              <input
                                id={`addr-${i}-country`}
                                value={address.country}
                                onChange={(e) => updateDraftAddress(i, { country: e.target.value })}
                                className="input"
                              />
                            </div>
                          </div>
                          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                            <label className="flex items-center gap-2 text-sm text-muted">
                              <input
                                type="checkbox"
                                checked={address.isDefault}
                                onChange={(e) =>
                                  setDraftAddresses((prev) =>
                                    prev.map((a, j) => ({
                                      ...a,
                                      isDefault: e.target.checked ? j === i : a.isDefault && j !== i,
                                    })),
                                  )
                                }
                                className="chk"
                              />
                              Default address
                            </label>
                            <span className="flex items-center gap-5">
                              <button
                                type="button"
                                onClick={() => removeDraftAddress(i)}
                                className="text-sm text-muted-2 transition hover:text-danger"
                              >
                                Remove
                              </button>
                              <button type="button" onClick={() => setAddrEditing(null)} className={textLinkCls}>
                                Done
                              </button>
                            </span>
                          </div>
                        </fieldset>
                      ) : (
                        <div
                          key={i}
                          className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[14px] border border-line px-4 py-3.5"
                        >
                          <div className="min-w-0 flex-1 basis-52">
                            <p className="font-medium leading-snug text-cream">
                              {address.street || "New address"}
                            </p>
                            <p className="mt-0.5 text-[13px] text-muted">
                              {[address.city, address.state].filter(Boolean).join(", ")}
                              {address.zipCode ? ` ${address.zipCode}` : ""}
                              {address.country ? ` · ${address.country}` : ""}
                            </p>
                          </div>
                          {address.isDefault && (
                            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                              Default
                            </span>
                          )}
                          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                            {!address.isDefault && (
                              <button
                                type="button"
                                onClick={() => setDefaultAddress(i)}
                                className={textLinkCls}
                              >
                                Set as default
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setAddrEditing(i)}
                              className={textLinkCls}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDraftAddress(i)}
                              className="text-sm text-muted-2 transition hover:text-danger"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                  {addrError && (
                    <p className="mt-4 text-sm text-danger" role="alert">
                      {addrError}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setAddrEditing(draftAddresses.length);
                        setDraftAddresses((prev) => [...prev, { ...emptyAddress }]);
                      }}
                      className={textLinkCls}
                    >
                      + Add Address
                    </button>
                    <span className="flex-1" />
                    <button
                      type="submit"
                      disabled={addrSaving}
                      className="btn btn--primary btn--sm disabled:opacity-60"
                    >
                      {addrSaving ? "Saving…" : "Save Changes"}
                    </button>
                  </div>
                </form>

                {/* Area 3 — password */}
                <form
                  aria-label="Password"
                  onSubmit={changePassword}
                  className="mt-8 border-t border-line pt-6"
                >
                  <h3 className="font-display text-[17px] font-semibold text-cream">Password</h3>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label htmlFor="ac-pw-current" className={labelCls}>
                        Current Password
                      </label>
                      <PasswordInput
                        id="ac-pw-current"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        autoComplete="current-password"
                        placeholder="Enter current password"
                      />
                    </div>
                    <div>
                      <label htmlFor="ac-pw-new" className={labelCls}>
                        New Password
                      </label>
                      <PasswordInput
                        id="ac-pw-new"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Enter new password"
                      />
                    </div>
                    <div>
                      <label htmlFor="ac-pw-confirm" className={labelCls}>
                        Confirm New Password
                      </label>
                      <PasswordInput
                        id="ac-pw-confirm"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Confirm new password"
                      />
                    </div>
                  </div>
                  {pwError && (
                    <p className="mt-4 text-sm text-danger" role="alert">
                      {pwError}
                    </p>
                  )}
                  {pwMessage && (
                    <p className="mt-4 text-sm text-success" role="status">
                      {pwMessage}
                    </p>
                  )}
                  <div className="mt-5 flex justify-end">
                    <button
                      type="submit"
                      disabled={pwSaving}
                      className="btn btn--primary btn--sm disabled:opacity-60"
                    >
                      {pwSaving ? "Updating…" : "Update Password"}
                    </button>
                  </div>
                </form>
                {user?.token && <TwoFactorSection token={user.token} />}
              </div>
            </div>
          )}
        </>
      )}

      {/* ── Photo cropper (1:1 only) ─────────────────────────── */}
      <ImageCropper imageSrc={cropSrc} onClose={closeCrop} onConfirm={confirmCrop} />
    </div>
  );
}
