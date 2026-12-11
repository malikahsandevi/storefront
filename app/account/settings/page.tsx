"use client";

// Account Settings (2026-12-11 redesign): Profile Information,
// Shipping Address, Change Password, Notifications (working
// toggles), Privacy & Security (2FA + login sessions) and the
// Delete Account danger card — reference layout, site theme,
// every control wired to the real backend.

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiCall, ApiError } from "@/lib/api";
import { useShop } from "@/lib/store";
import { useAccount, type AccountStats } from "@/components/account/AccountShell";
import {
  AccountCard,
  AvatarCircle,
  CardHead,
  PillButton,
  PillLink,
  Toggle,
  formatDate,
} from "@/components/account/ui";
import {
  ChangePasswordModal,
  DeleteAccountModal,
  EditProfileModal,
} from "@/components/account/popups";
import TwoFactorSection from "@/components/TwoFactorSection";
import {
  IconArrow,
  IconBox,
  IconCamera,
  IconCheck,
  IconHeart,
  IconHome,
  IconLock,
  IconMail,
  IconPin,
  IconShield,
  IconSupport,
  IconUser,
} from "@/components/icons";

interface LoginSession {
  _id: string;
  userAgent: string;
  ip: string;
  revokedAt: string | null;
  createdAt: string;
}

type Prefs = AccountStats["notificationPrefs"];

const PREF_ROWS: {
  key: keyof Prefs;
  icon: typeof IconBox;
  title: string;
  text: string;
}[] = [
  {
    key: "orderUpdates",
    icon: IconMail,
    title: "Order Updates",
    text: "Get notified about your order status",
  },
  {
    key: "specialOffers",
    icon: IconHeart,
    title: "Special Offers",
    text: "Receive exclusive deals and discounts",
  },
  {
    key: "productUpdates",
    icon: IconBox,
    title: "Product Updates",
    text: "Be the first to know about new arrivals",
  },
];

function deviceLabel(userAgent: string): string {
  if (!userAgent) return "Unknown device";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(userAgent)
    ? "Windows"
    : /Android/.test(userAgent)
      ? "Android"
      : /iPhone|iPad/.test(userAgent)
        ? "iOS"
        : /Mac OS/.test(userAgent)
          ? "macOS"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}

export default function AccountSettingsPage() {
  const { user, logout, expireSession } = useShop();
  const { profile, stats, refreshStats } = useAccount();
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsMessage, setPrefsMessage] = useState("");
  const [sessions, setSessions] = useState<LoginSession[] | null>(null);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    if (stats && prefs === null) setPrefs(stats.notificationPrefs);
  }, [stats, prefs]);

  useEffect(() => {
    if (!user) return;
    apiCall<{ sessions: LoginSession[] }>(
      "GET",
      "/api/storefront/me/sessions",
      undefined,
      user.token,
    )
      .then((data) => setSessions(data.sessions || []))
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          expireSession();
        } else {
          setSessions([]);
        }
      });
  }, [user, expireSession]);

  if (!profile) {
    return <p className="py-10 text-muted">Loading your settings…</p>;
  }

  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || profile.email;
  const defaultAddress =
    profile.addresses.find((a) => a.isDefault) || profile.addresses[0];

  const savePrefs = async (next: Prefs) => {
    if (!user) return;
    setPrefs(next);
    setPrefsSaving(true);
    setPrefsMessage("");
    try {
      const res = await apiCall<{ notificationPrefs: Prefs }>(
        "PUT",
        "/api/storefront/me/notification-prefs",
        next,
        user.token,
      );
      setPrefs(res.notificationPrefs);
      setPrefsMessage("Preferences saved.");
      refreshStats();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        return;
      }
      setPrefsMessage("Could not save preferences. Try again.");
    } finally {
      setPrefsSaving(false);
    }
  };

  const revokeAll = async () => {
    if (!user) return;
    setRevoking(true);
    try {
      await apiCall("POST", "/api/storefront/me/sessions/revoke-all", {}, user.token);
      // Every token — including this browser's — is now dead.
      logout();
      router.push("/");
    } catch {
      setRevoking(false);
    }
  };

  const activeSessions = (sessions || []).filter((s) => !s.revokedAt);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] font-bold leading-tight text-cream">
          Account Settings
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Manage your account settings and preferences
        </p>
      </div>

      {/* ── Profile Information ───────────────────────────── */}
      <AccountCard>
        <CardHead
          icon={<IconUser />}
          title="Profile Information"
          subtitle="Update your personal information"
          action={
            <PillButton onClick={() => setEditOpen(true)}>Edit Profile</PillButton>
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
          </div>
          <dl className="ml-auto grid grid-cols-3 gap-x-8 gap-y-4">
            <div>
              <dd className="font-display text-[26px] font-bold text-cream">
                {stats ? stats.totalOrders : "—"}
              </dd>
              <dt className="mt-1 text-[12.5px] text-muted">Total Orders</dt>
            </div>
            <div>
              <dd className="font-display text-[26px] font-bold text-cream">
                {stats ? stats.wishlistItems : "—"}
              </dd>
              <dt className="mt-1 text-[12.5px] text-muted">Wishlist Items</dt>
            </div>
            <div>
              <dd className="flex items-center gap-1.5 font-display text-[26px] font-bold text-cream">
                <span aria-hidden className="text-[22px] leading-none text-[#f59e0b]">★</span>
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* ── Shipping Address ────────────────────────────── */}
        <AccountCard>
          <CardHead
            icon={<IconPin />}
            title="Shipping Address"
            subtitle="Manage your shipping addresses"
            action={
              <PillLink href="/account/addresses">
                Manage Addresses <IconArrow className="h-4 w-4" />
              </PillLink>
            }
          />
          {defaultAddress ? (
            <div className="mt-5 flex items-start gap-4 rounded-2xl border border-line p-4">
              <span className="acct-icon-badge acct-icon-badge--teal">
                <IconHome />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium leading-snug text-cream">
                  {defaultAddress.street}
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  {[defaultAddress.city, defaultAddress.state, defaultAddress.zipCode]
                    .filter(Boolean)
                    .join(", ")}
                  {defaultAddress.country ? `, ${defaultAddress.country}` : ""}
                </p>
              </div>
              {defaultAddress.isDefault && <span className="acct-tier">Default</span>}
            </div>
          ) : (
            <p className="mt-5 text-sm text-muted">No saved address yet.</p>
          )}
          <Link
            href="/account/addresses"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sf-primary)] hover:underline"
          >
            + Add New Address
          </Link>
        </AccountCard>

        {/* ── Change Password ─────────────────────────────── */}
        <AccountCard id="password">
          <CardHead
            icon={<IconLock />}
            title="Change Password"
            subtitle="Keep your account secure"
            action={
              <PillButton onClick={() => setPasswordOpen(true)}>
                Update Password <IconArrow className="h-4 w-4" />
              </PillButton>
            }
          />
          <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl border border-line p-4">
            <span className="acct-icon-badge acct-icon-badge--teal">
              <IconShield />
            </span>
            <div className="min-w-0 flex-1">
              {stats?.passwordChangedAt ? (
                <>
                  <p className="text-sm text-muted">Last changed:</p>
                  <p className="font-medium text-cream">
                    {formatDate(stats.passwordChangedAt)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted">
                  Your password has not been changed since you joined
                  {stats?.memberSince ? ` on ${formatDate(stats.memberSince)}` : ""}.
                </p>
              )}
            </div>
            {stats?.passwordChangedAt && (
              <span className="mk-status mk-status--success">Up to Date</span>
            )}
          </div>
        </AccountCard>

        {/* ── Notifications ───────────────────────────────── */}
        <AccountCard id="notifications">
          <CardHead
            icon={<IconSupport />}
            title="Notifications"
            subtitle="Choose what you want to be notified about"
          />
          <div className="mt-4 divide-y divide-[var(--sf-line)]">
            {PREF_ROWS.map((row) => {
              const Icon = row.icon;
              const pressed = prefs ? prefs[row.key] : false;
              return (
                <div key={row.key} className="flex items-center gap-4 py-4">
                  <span className="acct-icon-badge">
                    <Icon />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-cream">{row.title}</p>
                    <p className="text-[13px] text-muted">{row.text}</p>
                  </div>
                  <Toggle
                    pressed={pressed}
                    label={row.title}
                    disabled={!prefs || prefsSaving}
                    onToggle={() => prefs && void savePrefs({ ...prefs, [row.key]: !pressed })}
                  />
                </div>
              );
            })}
          </div>
          {prefsMessage && (
            <p className="mt-2 text-sm text-success" role="status">
              {prefsMessage}
            </p>
          )}
        </AccountCard>

        {/* ── Privacy & Security ──────────────────────────── */}
        <AccountCard id="privacy">
          <CardHead
            icon={<IconShield />}
            title="Privacy &amp; Security"
            subtitle="Manage your privacy and security settings"
            tone="teal"
          />
          {user && <TwoFactorSection token={user.token} />}

          <div className="mt-6 border-t border-line pt-5">
            <div className="flex flex-wrap items-center gap-4">
              <span className="acct-icon-badge">
                <IconUser />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-cream">Login Sessions</p>
                <p className="text-[13px] text-muted">
                  {sessions === null
                    ? "Loading your sessions…"
                    : `${activeSessions.length} active session${activeSessions.length === 1 ? "" : "s"} on your account`}
                </p>
              </div>
              <PillButton onClick={() => setSessionsOpen((v) => !v)}>
                {sessionsOpen ? "Hide Sessions" : "View Sessions"}
              </PillButton>
            </div>

            {sessionsOpen && (
              <div className="mt-4">
                {sessions !== null && sessions.length === 0 && (
                  <p className="text-sm text-muted">
                    No login sessions recorded yet. New sign-ins will appear here.
                  </p>
                )}
                {sessions !== null && sessions.length > 0 && (
                  <ul className="divide-y divide-[var(--sf-line)]">
                    {sessions.map((session) => (
                      <li key={session._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-[14.5px] font-medium text-cream">
                            {deviceLabel(session.userAgent)}
                          </p>
                          <p className="text-[12.5px] text-muted">
                            {formatDate(session.createdAt)}
                            {session.ip ? ` · ${session.ip}` : ""}
                          </p>
                        </div>
                        {session.revokedAt ? (
                          <span className="mk-status mk-status--neutral">Signed out</span>
                        ) : (
                          <span className="mk-status mk-status--success">Active</span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {activeSessions.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <PillButton danger onClick={() => void revokeAll()} disabled={revoking}>
                      {revoking ? "Signing out…" : "Sign Out Everywhere"}
                    </PillButton>
                    <p className="text-[12.5px] text-muted">
                      Ends every session, including this browser.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </AccountCard>
      </div>

      {/* ── Delete Account ────────────────────────────────── */}
      <AccountCard id="delete" className="acct-danger-card">
        <div className="flex flex-wrap items-center gap-4">
          <span className="acct-icon-badge acct-icon-badge--danger">
            <IconLock />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[19px] font-semibold text-[var(--color-danger)]">
              Delete Account
            </h2>
            <p className="mt-0.5 text-[13.5px] text-muted">
              Permanently delete your account and all data
            </p>
          </div>
          <PillButton danger onClick={() => setDeleteOpen(true)}>
            Delete Account
          </PillButton>
        </div>
      </AccountCard>

      {editOpen && <EditProfileModal onClose={() => setEditOpen(false)} />}
      {passwordOpen && <ChangePasswordModal onClose={() => setPasswordOpen(false)} />}
      {deleteOpen && <DeleteAccountModal onClose={() => setDeleteOpen(false)} />}
    </div>
  );
}

