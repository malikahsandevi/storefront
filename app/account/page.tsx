"use client";

import { Playfair_Display } from "next/font/google";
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
} from "@/lib/api";
import { useShop, type ProductLike } from "@/lib/store";
import AccountAvatar from "@/components/AccountAvatar";
import ImageCropper from "@/components/ImageCropper";
import {
  IconArrow,
  IconBag,
  IconBox,
  IconCamera,
  IconCheck,
  IconHeart,
  IconLock,
  IconShield,
  IconTruck,
  IconUser,
} from "@/components/icons";

/** The reference's serif display face, loaded for this page
 *  only: its variable scopes the elegance to .acct-ref (the
 *  account root below) — no other page pays for or wears it. */
const acctSerif = Playfair_Display({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-acct-serif",
  display: "swap",
});

const emptyAddress: CustomerAddress = {
  street: "", city: "", state: "", zipCode: "", country: "Pakistan", isDefault: false,
};

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** The reference design's form language: a small semibold label
 *  above a soft-filled rounded input (the house .input). */
const labelCls = "mb-2 block text-[13px] font-semibold text-cream";

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[13px] font-semibold text-muted">{label}</p>
      <p className="mt-1 font-medium leading-snug text-cream">{value}</p>
    </div>
  );
}

/** Card header in the reference's language: a soft primary-tint
 *  icon disc, a display title with a quiet subtitle under it, and
 *  the card's actions at the far right. */
function CardHead({
  icon,
  title,
  sub,
  id,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  id: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-primary/15 text-primary">
        {icon}
      </span>
      <div className="min-w-0">
        <h2 id={id} className="font-display text-xl font-semibold text-cream">
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-muted">{sub}</p>
      </div>
      {children && <div className="ml-auto flex flex-wrap gap-2.5">{children}</div>}
    </div>
  );
}

/** Order status as the reference's soft-tinted pill: sage green
 *  for delivered, warm amber for anything in flight, a soft red
 *  for the cancelled/refunded family (.acct-status--* in
 *  globals.css, both modes). */
function statusPillCls(status: string) {
  const s = status.toLowerCase();
  if (s.includes("deliver") || s.includes("complete")) return "acct-status--ok";
  if (s.includes("cancel") || s.includes("refund") || s.includes("fail"))
    return "acct-status--bad";
  return "acct-status--warn";
}

/** My Account — rebuilt 2026-11-29 to Ahsan's reference design
 *  ("mujhy pasand hai isko ap lagwo"): a hero band (big "My
 *  Account" heading, subtitle, an abstract primary-tint blob —
 *  no stock imagery), quick links as soft pills, then separate
 *  cards in the reference's order and language: "Account
 *  Details" (profile column with camera badge | details),
 *  "Password & Security", "Recent Orders" as a table, and "My
 *  Collection" as product tiles. The page carries the
 *  reference's OWN visual identity, scoped under .acct-ref in
 *  globals.css (Ahsan's verdict on the palette-token build was
 *  "sara different hai"): warm cream ground, ivory-white cards,
 *  deep-green primary, sage tints, the orange hero tick, and a
 *  serif display face for the headings. The rest of the
 *  storefront keeps following the admin palette untouched.
 *
 *  Everything functional is the page Ahsan already had: the
 *  avatar's eye fills the profile block it lives in (and only
 *  that block), Change Photo runs the 1:1 cropper, editing is
 *  INLINE (Edit Profile swaps the details grid for a labelled
 *  form in the same card; the address book expands below it as
 *  mini-rows with per-address forms — same PUT /me draft model,
 *  no popups), the password form posts to its own endpoint, and
 *  the sign-in guard behaves exactly as before. Nothing from
 *  the reference that this system does not have was invented:
 *  no membership pill, no verified badge, no country-flag phone
 *  dropdown, no log-out-everywhere checkbox. */
export default function AccountPage() {
  const { user, ready, logout, expireSession, openAuth, wishlist, toggleWishlist, addToCart } =
    useShop();
  const router = useRouter();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  // Photo change: picking a file opens the 1:1 cropper; only its
  // cropped square ever uploads.
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  // True while the profile photo fills its block (eye view): the
  // block's own details fade out/in in sync with the morph.
  // Nothing else on the page is touched.
  const [cardFill, setCardFill] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");
  const [photoError, setPhotoError] = useState("");
  // Inline edit-profile drafts (the details grid itself edits)
  const [editing, setEditing] = useState(false);
  const [draftFirst, setDraftFirst] = useState("");
  const [draftLast, setDraftLast] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [editError, setEditError] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  // Inline address-book drafts (expands inside the details card)
  const [addrExpanded, setAddrExpanded] = useState(false);
  const [draftAddresses, setDraftAddresses] = useState<CustomerAddress[]>([]);
  const [addrError, setAddrError] = useState("");
  const [addrSaving, setAddrSaving] = useState(false);
  // Which draft address is open in its edit form (null = all rows
  // collapsed to their mini-row summaries).
  const [addrEditing, setAddrEditing] = useState<number | null>(null);
  // Password form (its own endpoint, as before)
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
    apiCall<CustomerProfile>("GET", "/api/storefront/me", undefined, user.token)
      .then(setProfile)
      .catch((err) => {
        // A 401/403 here means the session died after it was
        // restored — that is a sign-out, not a load error: drop
        // the session and the redirect above takes over. Only a
        // genuine failure for a live session shows the error.
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          expireSession();
        } else {
          setError("Could not load your profile.");
        }
      });
    apiCall<MyOrder[]>("GET", "/api/storefront/me/orders", undefined, user.token)
      .then(setOrders)
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          expireSession();
        } else {
          setOrders([]);
        }
      });
    apiCall<{ currency: string }>("GET", "/api/storefront/config")
      .then((config) => setCurrency(config.currency || "USD"))
      .catch(() => {});
  }, [user, expireSession]);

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

  const startEdit = () => {
    if (!profile) return;
    setDraftFirst(profile.firstName);
    setDraftLast(profile.lastName);
    setDraftPhone(profile.phone);
    setEditError("");
    setEditing(true);
  };

  const cancelEdit = () => {
    // Drafts are copies — dropping them restores the shown values.
    setEditing(false);
    setEditError("");
  };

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
      setEditing(false);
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

  const toggleAddresses = () => {
    if (!profile) return;
    if (!addrExpanded) {
      // Fresh copies on every expand: edits stay drafts until Save.
      setDraftAddresses(profile.addresses.map((a) => ({ ...a })));
      setAddrError("");
    }
    setAddrEditing(null);
    setAddrExpanded((open) => !open);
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
      setAddrExpanded(false);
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

  // Password change is its own form + endpoint: the current password
  // is the credential, so it never rides along with the profile save.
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

  const recentOrders = orders ? orders.slice(0, 5) : null;

  const quickLinks = [
    { href: "/track-order", label: "Track Order", icon: <IconTruck className="h-5 w-5" /> },
    { href: "/account/orders", label: "My Orders", icon: <IconBox className="h-5 w-5" /> },
    { href: "/wishlist", label: "Wishlist", icon: <IconHeart className="h-5 w-5" /> },
    { href: "/shop", label: "Continue Shopping", icon: <IconBag className="h-5 w-5" /> },
  ];

  return (
    <div className={`wrap py-10 md:py-14 acct-ref ${acctSerif.variable}`}>
      {/* ── HERO BAND ──────────────────────────────────────── */}
      <div className="relative overflow-hidden">
        {/* Decorative element: the reference's arched plant
            panel translated into layered organic shapes in sage
            and deep green (CSS only — no stock imagery). */}
        <div aria-hidden className="acct-hero-art">
          <div className="acct-hero-arch" />
          <div className="acct-hero-orb" />
          <div className="acct-hero-ring" />
        </div>
        <div className="relative flex flex-wrap items-start justify-between gap-4 pb-2 pt-2">
          <div>
            <h1 className="font-display text-[42px] font-bold leading-[1.05] text-cream md:text-6xl">
              My Account
            </h1>
            <p className="mt-3 text-muted">Manage your account details, orders and preferences.</p>
            <span aria-hidden className="acct-tick mt-4 block h-1 w-14 rounded-full" />
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push("/");
            }}
            className="btn btn--ghost btn--sm relative"
          >
            Sign Out
          </button>
        </div>
      </div>

      {error && (
        <p className="mt-4 text-sm text-primary" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="mt-4 text-sm text-emerald-400" role="status">
          {message}
        </p>
      )}

      {!profile && !error && <p className="mt-10 text-muted">Loading your profile…</p>}

      {profile && (
        <>
          {/* ── QUICK LINKS: a slim row of soft pills ──────── */}
          <nav className="acct-pills mt-8" aria-label="Account shortcuts">
            <ul className="flex flex-wrap gap-3">
              {quickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex items-center gap-3 rounded-full border border-line bg-[color-mix(in_srgb,var(--sf-text)_4%,transparent)] py-2 pl-2 pr-5 transition hover:border-primary/50"
                  >
                    <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-primary/15 text-primary">
                      {link.icon}
                    </span>
                    <span className="font-display text-sm font-medium text-cream">{link.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* ── ACCOUNT DETAILS ────────────────────────────── */}
          <div className="panel panel--pad mt-6" data-account-card>
            <CardHead
              icon={<IconUser className="h-5 w-5" />}
              title="Account Details"
              sub="Update your personal information"
              id="details-h"
            >
              {editing ? (
                <>
                  <button type="button" onClick={cancelEdit} className="btn btn--ghost btn--sm">
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="profile-form"
                    disabled={editSaving}
                    className="btn btn--primary btn--sm disabled:opacity-60"
                  >
                    {editSaving ? "Saving…" : "Save Changes"}
                    {!editSaving && <IconCheck className="h-4 w-4" />}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={startEdit} className="btn btn--ghost btn--sm">
                    Edit Profile
                  </button>
                  <button type="button" onClick={toggleAddresses} className="btn btn--ghost btn--sm">
                    {addrExpanded ? "Close Addresses" : "Manage Addresses"}
                  </button>
                </>
              )}
            </CardHead>

            <div className="mt-7 grid items-start gap-6 lg:grid-cols-[300px_1fr] lg:gap-8">
              {/* LEFT: the profile column — the photo's block.
                  The eye fills THIS block (and only this block);
                  the camera badge at the disc's bottom-right
                  opens the same change-photo crop flow. */}
              <section
                data-profile-card
                aria-label="Your profile"
                className="relative flex flex-col items-center rounded-[var(--radius)] px-6 py-7 text-center"
              >
                <div className="relative">
                  {/* The reference's soft sage blob behind the
                      disc; it fades with the block's content
                      while the photo fills the block. */}
                  <svg
                    aria-hidden
                    viewBox="0 0 200 200"
                    className="acct-blob"
                    style={{ opacity: cardFill ? 0 : 1 }}
                  >
                    <path
                      fill="var(--acct-sage-2)"
                      transform="translate(100 100)"
                      d="M42.7,-62.9C55.9,-52.1,67.6,-40.4,73.3,-26.4C79,-12.4,78.7,3.9,73.6,17.6C68.5,31.3,58.6,42.4,45.9,51.5C33.2,60.6,17.7,67.7,1.9,66.1C-13.9,64.5,-29.9,54.2,-43.5,42.7C-57.1,31.2,-68.3,18.5,-71.9,3.4C-75.5,-11.7,-71.5,-29.2,-62.3,-42.1C-53.1,-55,-38.7,-63.3,-23.9,-67.9C-9.1,-72.5,6.1,-73.4,20.3,-70.6C34.5,-67.8,42.7,-62.9,42.7,-62.9Z"
                    />
                    <path
                      fill="var(--acct-sage)"
                      transform="translate(118 92) scale(0.55)"
                      d="M42.7,-62.9C55.9,-52.1,67.6,-40.4,73.3,-26.4C79,-12.4,78.7,3.9,73.6,17.6C68.5,31.3,58.6,42.4,45.9,51.5C33.2,60.6,17.7,67.7,1.9,66.1C-13.9,64.5,-29.9,54.2,-43.5,42.7C-57.1,31.2,-68.3,18.5,-71.9,3.4C-75.5,-11.7,-71.5,-29.2,-62.3,-42.1C-53.1,-55,-38.7,-63.3,-23.9,-67.9C-9.1,-72.5,6.1,-73.4,20.3,-70.6C34.5,-67.8,42.7,-62.9,42.7,-62.9Z"
                    />
                  </svg>
                  <AccountAvatar name={fullName} avatar={profile.avatar} onFillChange={setCardFill} />
                  <button
                    type="button"
                    aria-label="Change photo"
                    title="Change photo"
                    disabled={photoBusy}
                    onClick={() => photoInputRef.current?.click()}
                    className="absolute z-10 flex h-[34px] w-[34px] items-center justify-center rounded-full border border-line bg-ink-2 text-cream shadow-lg transition hover:text-primary disabled:opacity-60"
                    style={{
                      left: "76%",
                      top: "94%",
                      transform: "translate(-50%, -50%)",
                      visibility: cardFill ? "hidden" : "visible",
                    }}
                  >
                    <IconCamera className="h-4 w-4" />
                  </button>
                </div>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onPhotoPicked}
                  className="hidden"
                  aria-label="Choose a new profile photo"
                />
                {/* Everything else in the block: fades out while
                    the photo fills the block, back in as it
                    returns. Only this block is affected. */}
                <div
                  aria-hidden={cardFill}
                  className="relative flex w-full flex-col items-center transition-opacity duration-300"
                  style={{ opacity: cardFill ? 0 : 1, pointerEvents: cardFill ? "none" : "auto" }}
                >
                  <h2 className="mt-5 font-display text-2xl font-semibold text-cream">{fullName}</h2>
                  <p className="mt-2 text-sm text-muted">Member since {memberSince}</p>
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => photoInputRef.current?.click()}
                    className="btn btn--ghost btn--sm mt-5 disabled:opacity-60"
                  >
                    {photoBusy ? "Uploading…" : "Change Photo"}
                  </button>
                  {photoMessage && (
                    <p className="mt-3 text-sm text-emerald-400" role="status">
                      {photoMessage}
                    </p>
                  )}
                  {photoError && (
                    <p className="mt-3 text-sm text-primary" role="alert">
                      {photoError}
                    </p>
                  )}
                </div>
              </section>

              {/* RIGHT: details — view grid, or the inline edit
                  form, with the address book below. Editing is
                  INLINE (Ahsan's order): no popup on this page. */}
              <section aria-labelledby="details-h" data-details-col>
                <form id="profile-form" onSubmit={saveProfile}>
                  {editing ? (
                    <>
                      <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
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
                            className="input cursor-not-allowed opacity-60"
                          />
                          <p className="mt-2 text-xs text-muted-2">
                            Your email is your sign-in and cannot be changed here.
                          </p>
                        </div>
                      </div>
                      <p className="mt-6 text-xs text-muted-2">
                        Member since {memberSinceFull}
                        {" · "}
                        {orders === null
                          ? "Orders placed —"
                          : `${orders.length} order${orders.length === 1 ? "" : "s"} placed`}
                      </p>
                    </>
                  ) : (
                    <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
                      <Detail label="Full name" value={fullName} />
                      <Detail label="Email" value={profile.email} />
                      <Detail label="Phone" value={profile.phone || "Not set"} />
                      <Detail
                        label="Default address"
                        value={
                          defaultAddress
                            ? `${defaultAddress.street}, ${defaultAddress.city}, ${defaultAddress.country}`
                            : "Not set"
                        }
                      />
                      <Detail label="Member since" value={memberSinceFull} />
                      <Detail
                        label="Orders placed"
                        value={orders === null ? "—" : String(orders.length)}
                      />
                    </div>
                  )}
                  {editing && editError && (
                    <p className="mt-4 text-sm text-primary" role="alert">
                      {editError}
                    </p>
                  )}
                </form>

                {/* The address book, expanded INLINE below the
                    details (mini-rows with per-address edit forms;
                    drafts stay drafts until the book's Save). Rows
                    and forms carry NO background of their own —
                    they sit on the card's surface with only a
                    hairline border. */}
                {addrExpanded && (
                  <form
                    onSubmit={saveAddresses}
                    className="mt-8 border-t border-line pt-6"
                    aria-label="Address book"
                  >
                    <h3 className="font-display text-lg font-medium text-cream">Addresses</h3>
                    {draftAddresses.length === 0 && (
                      <p className="mt-4 text-sm text-muted">
                        No saved addresses yet — add one to check out faster.
                      </p>
                    )}
                    <div className="mt-4 space-y-3">
                      {draftAddresses.map((address, i) =>
                        addrEditing === i ? (
                          <fieldset key={i} className="rounded-2xl border border-line p-5">
                            <div className="grid gap-4 sm:grid-cols-2">
                              <div className="sm:col-span-2">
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
                            <div className="mt-4 flex items-center justify-between">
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
                              <span className="flex items-center gap-4">
                                <button
                                  type="button"
                                  onClick={() => removeDraftAddress(i)}
                                  className="text-sm text-muted-2 transition hover:text-primary"
                                >
                                  Remove
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAddrEditing(null)}
                                  className="btn btn--ghost btn--sm"
                                >
                                  Done
                                </button>
                              </span>
                            </div>
                          </fieldset>
                        ) : (
                          <div
                            key={i}
                            className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line px-5 py-4"
                          >
                            <div className="min-w-0 flex-1 basis-52">
                              <p className="font-medium leading-snug text-cream">
                                {address.street || "New address"}
                              </p>
                              <p className="mt-0.5 text-sm text-muted">
                                {[address.city, address.state].filter(Boolean).join(", ")}
                                {address.zipCode ? ` ${address.zipCode}` : ""}
                                {address.country ? ` · ${address.country}` : ""}
                              </p>
                            </div>
                            {address.isDefault && (
                              <span className="rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary">
                                Default
                              </span>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              {!address.isDefault && (
                                <button
                                  type="button"
                                  onClick={() => setDefaultAddress(i)}
                                  className="btn btn--ghost btn--sm"
                                >
                                  Set as default
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setAddrEditing(i)}
                                className="btn btn--ghost btn--sm"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => removeDraftAddress(i)}
                                className="px-1 text-sm text-muted-2 transition hover:text-primary"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        ),
                      )}
                    </div>
                    {addrError && (
                      <p className="mt-4 text-sm text-primary" role="alert">
                        {addrError}
                      </p>
                    )}
                    <div className="mt-5 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setAddrEditing(draftAddresses.length);
                          setDraftAddresses((prev) => [...prev, { ...emptyAddress }]);
                        }}
                        className="btn btn--ghost"
                      >
                        + Add Address
                      </button>
                      <span className="flex-1" />
                      <button
                        type="button"
                        onClick={() => {
                          setAddrExpanded(false);
                          setAddrEditing(null);
                        }}
                        className="btn btn--ghost"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={addrSaving}
                        className="btn btn--primary disabled:opacity-60"
                      >
                        {addrSaving ? "Saving…" : "Save Changes"}
                      </button>
                    </div>
                  </form>
                )}
              </section>
            </div>
          </div>

          {/* ── PASSWORD & SECURITY ────────────────────────── */}
          <div className="panel panel--pad mt-6">
            <form onSubmit={changePassword}>
              <section aria-labelledby="pw-h">
                <div className="grid items-center gap-6 lg:grid-cols-[290px_1fr] lg:gap-10">
                  <div className="flex items-center gap-4">
                    <span className="flex h-16 w-16 flex-none items-center justify-center rounded-[26px] bg-primary/15 text-primary">
                      <IconShield className="h-8 w-8" />
                    </span>
                    <div>
                      <h2 id="pw-h" className="font-display text-xl font-semibold text-cream">
                        Password &amp; Security
                      </h2>
                      <p className="mt-0.5 text-sm text-muted">Keep your account safe and secure</p>
                    </div>
                  </div>
                  <div>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label htmlFor="ac-pw-current" className={labelCls}>
                          Current Password
                        </label>
                        <div className="relative">
                          <IconLock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-2" />
                          <input
                            id="ac-pw-current"
                            type="password"
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            className="input" style={{ paddingLeft: 44 }}
                            autoComplete="current-password"
                            placeholder="Enter current password"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="ac-pw-new" className={labelCls}>
                          New Password
                        </label>
                        <div className="relative">
                          <IconLock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-2" />
                          <input
                            id="ac-pw-new"
                            type="password"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            className="input" style={{ paddingLeft: 44 }}
                            autoComplete="new-password"
                            placeholder="Enter new password"
                          />
                        </div>
                      </div>
                      <div>
                        <label htmlFor="ac-pw-confirm" className={labelCls}>
                          Confirm New Password
                        </label>
                        <div className="relative">
                          <IconLock className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-2" />
                          <input
                            id="ac-pw-confirm"
                            type="password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="input" style={{ paddingLeft: 44 }}
                            autoComplete="new-password"
                            placeholder="Confirm new password"
                          />
                        </div>
                      </div>
                    </div>
                    {pwError && (
                      <p className="mt-4 text-sm text-primary" role="alert">
                        {pwError}
                      </p>
                    )}
                    {pwMessage && (
                      <p className="mt-4 text-sm text-emerald-400" role="status">
                        {pwMessage}
                      </p>
                    )}
                    <div className="mt-5 flex justify-end">
                      <button
                        type="submit"
                        disabled={pwSaving}
                        className="btn btn--primary disabled:opacity-60"
                      >
                        {pwSaving ? "Updating…" : "Update Password"}
                        {!pwSaving && <IconArrow className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            </form>
          </div>

          {/* ── RECENT ORDERS ──────────────────────────────── */}
          <section className="panel panel--pad mt-6" aria-labelledby="my-orders-h">
            <CardHead
              icon={<IconBag className="h-5 w-5" />}
              title="Recent Orders"
              sub="Track and view your latest orders"
              id="my-orders-h"
            >
              <Link href="/account/orders" className="btn btn--ghost btn--sm">
                View All Orders
                <IconArrow className="h-4 w-4" />
              </Link>
            </CardHead>
            {recentOrders === null && <p className="mt-6 text-muted">Loading your orders…</p>}
            {recentOrders !== null && recentOrders.length === 0 && (
              <div className="mt-6 rounded-2xl border border-line px-6 py-8 text-center">
                <p className="font-semibold text-cream">No orders yet.</p>
                <p className="mt-2 text-sm text-muted">
                  When you place an order it will appear here.
                </p>
                <Link href="/shop" className="btn btn--primary btn--sm mt-5">
                  Start Shopping
                </Link>
              </div>
            )}
            {recentOrders !== null && recentOrders.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[660px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-2">
                      <th className="py-3 pr-4">Order #</th>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 pr-4">Total</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order._id} className="border-b border-line/60 last:border-0">
                        <td className="py-4 pr-4">
                          <span className="flex min-w-0 items-center gap-3">
                            {order.items[0]?.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={order.items[0].image}
                                alt=""
                                loading="lazy"
                                className="h-11 w-11 flex-none rounded-xl object-cover"
                              />
                            ) : (
                              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-primary/15 font-display text-base text-primary">
                                {(order.items[0]?.name || order.orderNumber).charAt(0)}
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="block font-display font-semibold text-cream">
                                {order.orderNumber}
                              </span>
                              <span className="text-xs text-muted">
                                {order.items.reduce((sum, item) => sum + item.quantity, 0)} item(s)
                              </span>
                            </span>
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-4 pr-4 text-sm text-muted">
                          {new Date(order.createdAt).toLocaleDateString("en-US", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </td>
                        <td className="py-4 pr-4">
                          <span
                            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusPillCls(order.status)}`}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-4 pr-4 font-display font-semibold text-cream">
                          {formatMoney(order.total, currency)}
                        </td>
                        <td className="py-4 text-right">
                          <Link
                            href={`/account/orders/${order._id}`}
                            className="btn btn--ghost btn--sm"
                          >
                            View Details
                            <IconArrow className="h-4 w-4" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* ── MY COLLECTION (wishlist) ───────────────────── */}
          <section className="panel panel--pad mt-6" aria-labelledby="my-collection-h">
            <CardHead
              icon={<IconHeart className="h-5 w-5" />}
              title="My Collection"
              sub="Your favorite products"
              id="my-collection-h"
            >
              <Link href="/wishlist" className="btn btn--ghost btn--sm">
                View All Collection
                <IconArrow className="h-4 w-4" />
              </Link>
            </CardHead>
            {wishlist.length === 0 && (
              <div className="mt-6 rounded-2xl border border-line px-6 py-8 text-center">
                <p className="font-semibold text-cream">Your collection is empty.</p>
                <p className="mt-2 text-sm text-muted">
                  Products you save to your wishlist will appear here.
                </p>
                <Link href="/shop" className="btn btn--primary btn--sm mt-5">
                  Browse Products
                </Link>
              </div>
            )}
            {wishlist.length > 0 && (
              <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-[18px] lg:grid-cols-4">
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
                    <article
                      key={entry.productId}
                      className="acct-tile flex flex-col rounded-[18px] border border-line p-3"
                    >
                      <div className="relative overflow-hidden rounded-xl">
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
                            <span className="absolute inset-0 flex items-center justify-center font-display text-4xl text-line">
                              {entry.name.charAt(0)}
                            </span>
                          )}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleWishlist(like)}
                          aria-label={`Remove ${entry.name} from your collection`}
                          title="Remove from collection"
                          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full border border-line bg-ink-2 text-primary shadow-md transition hover:scale-105"
                        >
                          <IconHeart className="h-[18px] w-[18px] fill-current" />
                        </button>
                      </div>
                      <h3 className="mt-3 font-display text-[15px] font-medium leading-snug text-cream">
                        <Link href={`/product/${entry.slug}`}>{entry.name}</Link>
                      </h3>
                      <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
                        <p className="font-display font-semibold text-cream">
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
                          className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-primary text-white shadow-md transition hover:bg-primary-dark disabled:opacity-40"
                        >
                          <IconBag className="h-[18px] w-[18px]" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* ── Photo cropper (1:1 only) ─────────────────────────── */}
      <ImageCropper imageSrc={cropSrc} onClose={closeCrop} onConfirm={confirmCrop} />
    </div>
  );
}
