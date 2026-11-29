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
} from "@/lib/api";
import { useShop, type ProductLike } from "@/lib/store";
import AccountAvatar from "@/components/AccountAvatar";
import ImageCropper from "@/components/ImageCropper";
import {
  IconArrow,
  IconCamera,
  IconHeart,
  IconLock,
} from "@/components/icons";

const emptyAddress: CustomerAddress = {
  street: "", city: "", state: "", zipCode: "", country: "Pakistan", isDefault: false,
};

const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Small-caps micro-label — the page's label language, for form
 *  fields and read-only detail rows alike. */
const labelCls =
  "mb-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-2";

/** Quiet text action — the page's button language outside the
 *  one or two solid primary actions. */
const linkCls =
  "inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.16em] text-muted transition hover:text-primary";
const linkPrimaryCls =
  "inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.16em] text-primary transition hover:text-cream";

/** Editorial section header: a full-width hairline, the section
 *  number in mono primary, the title in small caps, and the
 *  section's actions as quiet text links at the right. */
function SectionHead({
  no,
  title,
  id,
  children,
}: {
  no: string;
  title: string;
  id: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-t border-line pt-5">
      <h2 id={id} className="flex items-baseline gap-4">
        <span className="mono-label text-primary">{no}</span>
        <span className="text-sm font-semibold uppercase tracking-[0.24em] text-cream">
          {title}
        </span>
      </h2>
      {children && (
        <div className="flex flex-wrap items-center gap-x-7 gap-y-2">{children}</div>
      )}
    </div>
  );
}

/** One read-only detail: small-caps label left, value right, a
 *  hairline under the row. No box, no panel. */
function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-8 border-b border-line py-[18px]">
      <p className="flex-none text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-2">
        {label}
      </p>
      <p className="min-w-0 text-right font-medium leading-snug text-cream">{value}</p>
    </div>
  );
}

/** Order status as coloured TEXT with a small dot (no pill):
 *  green for delivered, red for the cancelled/refunded family,
 *  the palette primary for anything in flight. */
function statusTextCls(status: string) {
  const s = status.toLowerCase();
  if (s.includes("deliver") || s.includes("complete")) return "text-emerald-500";
  if (s.includes("cancel") || s.includes("refund") || s.includes("fail"))
    return "text-red-400";
  return "text-primary";
}

/** My Account — EDITORIAL rebuild 2026-11-30 (Ahsan: no profile
 *  page he found pleased him, our boxed UI is "ugly" — "ap koi
 *  modern sa design version use krky kuch bna do"): the boxes
 *  are GONE. No cards, no panels, no glass, no glow — the page
 *  is one open column in the storefront's own hodl language:
 *  content sits directly on the page background, organised by
 *  oversized display type, numbered section headers (01–05)
 *  over 1px hairlines, label/value rows on hairlines, underline
 *  form fields, and bare product imagery for the collection.
 *
 *  Everything functional is unchanged underneath: the photo in
 *  01 Profile fills the ENTIRE profile band from its eye badge
 *  (cross at the band's top-right, Esc closes), Change Photo /
 *  the camera badge run the 1:1 cropper, editing is INLINE
 *  (Edit Profile swaps the details rows for an underline form;
 *  the address book expands below as hairline rows with
 *  per-address underline forms — same PUT /me draft model, no
 *  popups), the password form posts to its own endpoint, and
 *  the sign-in guard behaves exactly as before. Nothing is
 *  invented: no membership pill, no verified badge, no
 *  country-flag phone dropdown, no log-out-everywhere checkbox
 *  — and the band stats are real counts from the loaded data
 *  (orders / wishlist / addresses). */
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
  // True while the profile photo fills the band (eye view): the
  // band's other content fades out/in in sync with the morph.
  // Nothing else on the page is touched.
  const [bandFill, setBandFill] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMessage, setPhotoMessage] = useState("");
  const [photoError, setPhotoError] = useState("");
  // Inline edit-profile drafts (the details rows themselves edit)
  const [editing, setEditing] = useState(false);
  const [draftFirst, setDraftFirst] = useState("");
  const [draftLast, setDraftLast] = useState("");
  const [draftPhone, setDraftPhone] = useState("");
  const [editError, setEditError] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const detailsRef = useRef<HTMLElement>(null);
  // Inline address-book drafts (expands inside the details section)
  const [addrExpanded, setAddrExpanded] = useState(false);
  const [draftAddresses, setDraftAddresses] = useState<CustomerAddress[]>([]);
  const [addrError, setAddrError] = useState("");
  const [addrSaving, setAddrSaving] = useState(false);
  // Which draft address is open in its edit form (null = all rows
  // collapsed to their one-line summaries).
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
  const firstName = profile ? profile.firstName || fullName : "";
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

  /** The band's Edit Profile: switch the details section into
   *  edit mode and bring it into view. */
  const editFromBand = () => {
    startEdit();
    requestAnimationFrame(() => {
      detailsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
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
    { href: "/track-order", label: "Track Order" },
    { href: "/account/orders", label: "My Orders" },
    { href: "/wishlist", label: "Wishlist" },
    { href: "/shop", label: "Continue Shopping" },
  ];

  const bandStats = [
    {
      label: "Orders placed",
      value: orders === null ? "—" : String(orders.length),
    },
    { label: "Wishlist items", value: String(wishlist.length) },
    {
      label: "Saved addresses",
      value: profile ? String(profile.addresses.length) : "—",
    },
  ];

  return (
    <div className="wrap py-12 md:py-16">
      {error && (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="text-sm text-emerald-400" role="status">
          {message}
        </p>
      )}

      {!profile && !error && <p className="mt-10 text-muted">Loading your profile…</p>}

      {profile && (
        <>
          {/* ── HEADER ─────────────────────────────────────── */}
          <header>
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-2">
              <span aria-hidden className="h-px w-9 bg-primary" />
              My Account
            </p>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
              <h1 className="font-display text-[54px] font-bold leading-[0.98] tracking-[-0.02em] text-cream md:text-[76px]">
                Hello, {firstName}
              </h1>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className={`${linkCls} pb-2`}
              >
                Sign Out
                <IconArrow className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-8" aria-label="Account shortcuts">
              <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
                {quickLinks.map((link, i) => (
                  <li key={link.href} className="flex items-center gap-6">
                    {i > 0 && <span aria-hidden className="hidden h-3 w-px bg-line sm:block" />}
                    <Link
                      href={link.href}
                      className="text-[12.5px] font-semibold uppercase tracking-[0.16em] text-muted transition hover:text-primary"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </header>

          {/* ── 01 PROFILE ─────────────────────────────────── */}
          <div className="mt-14 md:mt-20">
            <SectionHead no="01" title="Profile" id="profile-h" />
            <section
              data-profile-card
              aria-label="Your profile"
              className="relative mt-9 grid gap-9 md:grid-cols-[minmax(0,340px)_1fr] md:gap-12 lg:grid-cols-[minmax(0,400px)_1fr]"
            >
              {/* LEFT: the photo as editorial imagery. The eye
                  on it fills the ENTIRE band; the camera badge
                  at its corner opens the change-photo crop flow. */}
              <div className="relative aspect-[4/5] w-full">
                <AccountAvatar name={fullName} avatar={profile.avatar} onFillChange={setBandFill} />
                <button
                  type="button"
                  aria-label="Change photo"
                  title="Change photo"
                  disabled={photoBusy}
                  onClick={() => photoInputRef.current?.click()}
                  className="absolute bottom-3 left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/50 text-white shadow-lg backdrop-blur-sm transition hover:bg-primary disabled:opacity-60"
                  style={{ visibility: bandFill ? "hidden" : "visible" }}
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

              {/* RIGHT: identity, real quick stats, actions.
                  Fades out while the photo fills the band. */}
              <div
                aria-hidden={bandFill}
                className="flex flex-col justify-center transition-opacity duration-300"
                style={{ opacity: bandFill ? 0 : 1, pointerEvents: bandFill ? "none" : "auto" }}
              >
                <h2 className="font-display text-[40px] font-bold leading-[1.05] tracking-[-0.01em] text-cream md:text-[44px]">
                  {fullName}
                </h2>
                <p className="mt-3 text-[15px] text-muted">{profile.email}</p>
                <p className="mt-1 text-sm text-muted-2">Member since {memberSince}</p>

                <dl className="mt-10 flex flex-wrap gap-y-6">
                  {bandStats.map((stat, i) => (
                    <div
                      key={stat.label}
                      className={
                        i === 0
                          ? "pr-8"
                          : "border-l border-line px-8"
                      }
                    >
                      <dd className="font-display text-[34px] font-semibold leading-none text-cream">
                        {stat.value}
                      </dd>
                      <dt className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-2">
                        {stat.label}
                      </dt>
                    </div>
                  ))}
                </dl>

                <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
                  <button type="button" onClick={editFromBand} className="btn btn--primary">
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={() => photoInputRef.current?.click()}
                    className={`${linkCls} disabled:opacity-60`}
                  >
                    {photoBusy ? "Uploading…" : "Change Photo"}
                    {!photoBusy && <IconArrow className="h-4 w-4" />}
                  </button>
                </div>
                {photoMessage && (
                  <p className="mt-5 text-sm text-emerald-400" role="status">
                    {photoMessage}
                  </p>
                )}
                {photoError && (
                  <p className="mt-5 text-sm text-red-400" role="alert">
                    {photoError}
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* ── 02 ACCOUNT DETAILS ─────────────────────────── */}
          <section
            ref={detailsRef}
            data-account-card
            aria-labelledby="details-h"
            className="mt-16 scroll-mt-28 md:mt-24"
          >
            <SectionHead no="02" title="Account Details" id="details-h">
              {editing ? (
                <>
                  <button type="button" onClick={cancelEdit} className={linkCls}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    form="profile-form"
                    disabled={editSaving}
                    className={`${linkPrimaryCls} disabled:opacity-60`}
                  >
                    {editSaving ? "Saving…" : "Save Changes"}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={startEdit} className={linkCls}>
                    Edit Profile
                  </button>
                  <button type="button" onClick={toggleAddresses} className={linkCls}>
                    {addrExpanded ? "Close Addresses" : "Manage Addresses"}
                  </button>
                </>
              )}
            </SectionHead>

            <div className="mt-4" data-details-col>
              <form id="profile-form" onSubmit={saveProfile}>
                {editing ? (
                  <>
                    <div className="grid gap-x-10 gap-y-7 pt-5 sm:grid-cols-2">
                      <div>
                        <label className={labelCls} htmlFor="ac-first">
                          First name
                        </label>
                        <input
                          id="ac-first"
                          value={draftFirst}
                          onChange={(e) => setDraftFirst(e.target.value)}
                          className="uline"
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
                          className="uline"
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
                          className="uline"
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
                          className="uline cursor-not-allowed"
                        />
                        <p className="mt-2 text-xs text-muted-2">
                          Your email is your sign-in and cannot be changed here.
                        </p>
                      </div>
                    </div>
                    <p className="mt-7 text-xs text-muted-2">
                      Member since {memberSinceFull}
                      {" · "}
                      {orders === null
                        ? "Orders placed —"
                        : `${orders.length} order${orders.length === 1 ? "" : "s"} placed`}
                    </p>
                  </>
                ) : (
                  <div className="grid gap-x-14 sm:grid-cols-2">
                    <DetailRow label="Full name" value={fullName} />
                    <DetailRow label="Email" value={profile.email} />
                    <DetailRow label="Phone" value={profile.phone || "Not set"} />
                    <DetailRow
                      label="Default address"
                      value={
                        defaultAddress
                          ? `${defaultAddress.street}, ${defaultAddress.city}, ${defaultAddress.country}`
                          : "Not set"
                      }
                    />
                    <DetailRow label="Member since" value={memberSinceFull} />
                    <DetailRow
                      label="Orders placed"
                      value={orders === null ? "—" : String(orders.length)}
                    />
                  </div>
                )}
                {editing && editError && (
                  <p className="mt-4 text-sm text-red-400" role="alert">
                    {editError}
                  </p>
                )}
              </form>

              {/* The address book, expanded INLINE below the
                  details (hairline rows with per-address edit
                  forms; drafts stay drafts until the book's
                  Save). Rows and forms carry NO background of
                  their own — they sit on the open page with only
                  hairlines between them. */}
              {addrExpanded && (
                <form
                  onSubmit={saveAddresses}
                  className="mt-10 border-t border-line pt-7"
                  aria-label="Address book"
                >
                  <h3 className="font-display text-[22px] font-semibold text-cream">Addresses</h3>
                  {draftAddresses.length === 0 && (
                    <p className="mt-4 text-sm text-muted">
                      No saved addresses yet — add one to check out faster.
                    </p>
                  )}
                  <div className="mt-2 space-y-3">
                    {draftAddresses.map((address, i) =>
                      addrEditing === i ? (
                        <fieldset key={i} className="border-b border-line py-6">
                          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                            <div className="sm:col-span-2">
                              <label className={labelCls} htmlFor={`addr-${i}-street`}>
                                Street address
                              </label>
                              <input
                                id={`addr-${i}-street`}
                                value={address.street}
                                onChange={(e) => updateDraftAddress(i, { street: e.target.value })}
                                className="uline"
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
                                className="uline"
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
                                className="uline"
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
                                className="uline"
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
                                className="uline"
                              />
                            </div>
                          </div>
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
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
                            <span className="flex items-center gap-6">
                              <button
                                type="button"
                                onClick={() => removeDraftAddress(i)}
                                className="text-sm text-muted-2 transition hover:text-red-400"
                              >
                                Remove
                              </button>
                              <button type="button" onClick={() => setAddrEditing(null)} className={linkCls}>
                                Done
                              </button>
                            </span>
                          </div>
                        </fieldset>
                      ) : (
                        <div
                          key={i}
                          className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-5"
                        >
                          <div className="min-w-0 flex-1 basis-52">
                            <p className="font-medium leading-snug text-cream">
                              {address.street || "New address"}
                            </p>
                            <p className="mt-1 text-sm text-muted">
                              {[address.city, address.state].filter(Boolean).join(", ")}
                              {address.zipCode ? ` ${address.zipCode}` : ""}
                              {address.country ? ` · ${address.country}` : ""}
                            </p>
                          </div>
                          {address.isDefault && (
                            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
                              Default
                            </span>
                          )}
                          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                            {!address.isDefault && (
                              <button
                                type="button"
                                onClick={() => setDefaultAddress(i)}
                                className={linkCls}
                              >
                                Set as default
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setAddrEditing(i)}
                              className={linkCls}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => removeDraftAddress(i)}
                              className="text-sm text-muted-2 transition hover:text-red-400"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                  {addrError && (
                    <p className="mt-4 text-sm text-red-400" role="alert">
                      {addrError}
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-3">
                    <button
                      type="button"
                      onClick={() => {
                        setAddrEditing(draftAddresses.length);
                        setDraftAddresses((prev) => [...prev, { ...emptyAddress }]);
                      }}
                      className={linkCls}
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
                      className={linkCls}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={addrSaving}
                      className="btn btn--primary btn--sm disabled:opacity-60"
                    >
                      {addrSaving ? "Saving…" : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </section>

          {/* ── 03 PASSWORD & SECURITY ─────────────────────── */}
          <section aria-labelledby="pw-h" className="mt-16 md:mt-24">
            <SectionHead no="03" title="Password & Security" id="pw-h" />
            <form onSubmit={changePassword} className="mt-9 max-w-xl">
              <div className="grid gap-7">
                <div>
                  <label htmlFor="ac-pw-current" className={labelCls}>
                    Current Password
                  </label>
                  <div className="relative">
                    <IconLock className="pointer-events-none absolute left-0 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-2" />
                    <input
                      id="ac-pw-current"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="uline"
                      style={{ paddingLeft: 30 }}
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
                    <IconLock className="pointer-events-none absolute left-0 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-2" />
                    <input
                      id="ac-pw-new"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="uline"
                      style={{ paddingLeft: 30 }}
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
                    <IconLock className="pointer-events-none absolute left-0 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted-2" />
                    <input
                      id="ac-pw-confirm"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="uline"
                      style={{ paddingLeft: 30 }}
                      autoComplete="new-password"
                      placeholder="Confirm new password"
                    />
                  </div>
                </div>
              </div>
              {pwError && (
                <p className="mt-5 text-sm text-red-400" role="alert">
                  {pwError}
                </p>
              )}
              {pwMessage && (
                <p className="mt-5 text-sm text-emerald-400" role="status">
                  {pwMessage}
                </p>
              )}
              <button
                type="submit"
                disabled={pwSaving}
                className="btn btn--primary mt-8 disabled:opacity-60"
              >
                {pwSaving ? "Updating…" : "Update Password"}
                {!pwSaving && <IconArrow className="arr h-4 w-4" />}
              </button>
            </form>
          </section>

          {/* ── 04 RECENT ORDERS ───────────────────────────── */}
          <section aria-labelledby="my-orders-h" className="mt-16 md:mt-24">
            <SectionHead no="04" title="Recent Orders" id="my-orders-h">
              <Link href="/account/orders" className={linkCls}>
                View All Orders
                <IconArrow className="h-4 w-4" />
              </Link>
            </SectionHead>
            {recentOrders === null && <p className="mt-8 text-muted">Loading your orders…</p>}
            {recentOrders !== null && recentOrders.length === 0 && (
              <div className="mt-9">
                <p className="font-display text-[22px] font-semibold text-cream">No orders yet.</p>
                <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">
                  When you place an order it will appear here.
                </p>
                <Link href="/shop" className="btn btn--primary btn--sm mt-6">
                  Start Shopping
                </Link>
              </div>
            )}
            {recentOrders !== null && recentOrders.length > 0 && (
              <ul>
                {recentOrders.map((order) => (
                  <li
                    key={order._id}
                    className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-line py-5"
                  >
                    {order.items[0]?.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={order.items[0].image}
                        alt=""
                        loading="lazy"
                        className="h-14 w-14 flex-none rounded-[10px] object-cover"
                      />
                    ) : (
                      <span className="flex h-14 w-14 flex-none items-center justify-center rounded-[10px] bg-primary/15 font-display text-lg text-primary">
                        {(order.items[0]?.name || order.orderNumber).charAt(0)}
                      </span>
                    )}
                    <span className="min-w-0 flex-1 basis-44">
                      <span className="block truncate font-display text-[17px] font-semibold text-cream">
                        {order.orderNumber}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-muted">
                        {new Date(order.createdAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                        {" · "}
                        {order.items.reduce((sum, item) => sum + item.quantity, 0)} item(s)
                      </span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-2 text-[13px] font-semibold ${statusTextCls(order.status)}`}
                    >
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
                      {order.status}
                    </span>
                    <span className="font-display text-[17px] font-semibold text-cream">
                      {formatMoney(order.total, currency)}
                    </span>
                    <Link href={`/account/orders/${order._id}`} className={linkCls}>
                      View Details
                      <IconArrow className="h-4 w-4" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ── 05 MY COLLECTION ───────────────────────────── */}
          <section aria-labelledby="my-collection-h" className="mt-16 md:mt-24">
            <SectionHead no="05" title="My Collection" id="my-collection-h">
              <Link href="/wishlist" className={linkCls}>
                View All Collection
                <IconArrow className="h-4 w-4" />
              </Link>
            </SectionHead>
            {wishlist.length === 0 && (
              <div className="mt-9">
                <p className="font-display text-[22px] font-semibold text-cream">
                  Your collection is empty.
                </p>
                <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">
                  Products you save to your wishlist will appear here.
                </p>
                <Link href="/shop" className="btn btn--primary btn--sm mt-6">
                  Browse Products
                </Link>
              </div>
            )}
            {wishlist.length > 0 && (
              <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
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
                            <span className="absolute inset-0 flex items-center justify-center bg-surface font-display text-4xl text-line">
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
                        className={`${linkCls} mt-2.5 disabled:opacity-40`}
                      >
                        {entry.stock <= 0 ? "Out of Stock" : "Add to Cart"}
                      </button>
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
