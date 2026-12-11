"use client";

// Account popups matching the reference design: Edit Profile,
// Edit Address, Change Password, Delete Account. Shared popup
// rule: backdrop click closes, page behind never scrolls
// (useScrollLock), Esc closes. Every save goes through the real
// backend endpoints the old account page used.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  apiCall,
  ApiError,
  type CustomerAddress,
  type CustomerProfile,
} from "@/lib/api";
import { useShop } from "@/lib/store";
import { useScrollLock } from "@/lib/useScrollLock";
import { useAccount } from "./AccountShell";
import { AvatarCircle, PillButton } from "./ui";
import PasswordInput from "@/components/PasswordInput";
import CustomSelect from "@/components/CustomSelect";
import ImageCropper from "@/components/ImageCropper";
import { IconCamera, IconClose, IconLock, IconPin, IconUser } from "@/components/icons";

const labelCls = "mb-1.5 block text-[13px] font-medium text-muted";
const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

function Modal({
  title,
  subtitle,
  icon,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useScrollLock(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="auth-root" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Close" className="auth__backdrop" onClick={onClose} />
      <div className={`auth__card ${wide ? "auth__card--wide" : ""}`} style={wide ? undefined : { width: "min(560px, 100%)" }}>
        <div className="auth__head">
          <div className="flex items-center gap-3.5">
            <span className="acct-icon-badge">{icon}</span>
            <div>
              <h2 className="font-display text-[21px] font-semibold leading-snug text-cream">
                {title}
              </h2>
              <p className="text-[13px] text-muted">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-muted transition hover:text-cream"
          >
            <IconClose className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function FormError({ error }: { error: string }) {
  if (!error) return null;
  return (
    <p className="mt-4 text-sm text-danger" role="alert">
      {error}
    </p>
  );
}

/** Edit Profile: photo (1:1 cropper upload), full name, email
 *  (disabled — it is the sign-in), phone. */
export function EditProfileModal({ onClose }: { onClose: () => void }) {
  const { user, expireSession } = useShop();
  const { profile, setProfile } = useAccount();
  const [fullName, setFullName] = useState(
    profile ? `${profile.firstName} ${profile.lastName}`.trim() : "",
  );
  const [phone, setPhone] = useState(profile?.phone || "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  if (!profile || !user) return null;

  const onPhotoPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    if (!AVATAR_TYPES.includes(file.type)) {
      setError("Use a JPG, PNG or WebP photo.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choose a photo of 5 MB or smaller.");
      return;
    }
    setCropSrc(URL.createObjectURL(file));
  };

  const closeCrop = () => {
    setCropSrc((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  const confirmCrop = async (dataUrl: string) => {
    setPhotoBusy(true);
    try {
      const updated = await apiCall<CustomerProfile>(
        "POST",
        "/api/storefront/me/avatar",
        { dataUrl },
        user.token,
      );
      setProfile(updated);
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

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) {
      setError("Enter your name.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const updated = await apiCall<CustomerProfile>(
        "PUT",
        "/api/storefront/me",
        {
          firstName: parts[0],
          lastName: parts.slice(1).join(" "),
          phone: phone.trim(),
          addresses: profile.addresses,
        },
        user.token,
      );
      setProfile(updated);
      onClose();
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        return;
      }
      setError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Edit Profile"
      subtitle="Update your personal information"
      icon={<IconUser />}
      onClose={onClose}
    >
      <form onSubmit={save} className="mt-6">
        <div className="flex flex-wrap items-center gap-5">
          <span className="relative flex-none">
            <AvatarCircle name={fullName || profile.email} avatar={profile.avatar} size={104} />
            <button
              type="button"
              aria-label="Change photo"
              title="Change photo"
              disabled={photoBusy}
              onClick={() => photoInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--sf-primary)] text-white shadow-lg disabled:opacity-60"
            >
              <IconCamera className="h-4 w-4" />
            </button>
          </span>
          <div>
            <PillButton onClick={() => photoInputRef.current?.click()} disabled={photoBusy}>
              {photoBusy ? "Uploading…" : "Change Photo"}
            </PillButton>
            <p className="mt-2 text-xs text-muted-2">JPG, PNG or WebP (Max 5MB)</p>
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={onPhotoPicked}
            className="hidden"
            aria-label="Choose a new profile photo"
          />
        </div>

        <div className="mt-6 space-y-5">
          <div>
            <label className={labelCls} htmlFor="ep-name">Full Name</label>
            <input
              id="ep-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input"
              autoComplete="name"
              required
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="ep-email">Email Address</label>
            <input
              id="ep-email"
              value={profile.email}
              disabled
              className="input cursor-not-allowed opacity-70"
            />
            <p className="mt-1.5 text-xs text-muted-2">
              Your email is your sign-in and cannot be changed here.
            </p>
          </div>
          <div>
            <label className={labelCls} htmlFor="ep-phone">Phone Number</label>
            <input
              id="ep-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input"
              autoComplete="tel"
              placeholder="+92 300 1234567"
            />
          </div>
        </div>

        <FormError error={error} />
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <PillButton onClick={onClose}>Cancel</PillButton>
          <PillButton type="submit" solid disabled={saving}>
            {saving ? "Saving…" : "Save Changes"}
          </PillButton>
        </div>
      </form>
      <ImageCropper imageSrc={cropSrc} onClose={closeCrop} onConfirm={confirmCrop} />
    </Modal>
  );
}

const COUNTRIES = [
  "Pakistan", "India", "Bangladesh", "United Arab Emirates", "Saudi Arabia",
  "United Kingdom", "United States", "Canada", "Australia", "Germany",
  "France", "Netherlands", "Qatar", "Kuwait", "Oman", "Bahrain",
  "Malaysia", "Singapore", "China", "Japan", "Other",
];

/** Edit / add one address. The backend address book stores
 *  street/city/state/zip/country/default only, so those are the
 *  fields — saved by replacing the whole list through PUT /me,
 *  exactly like the old account page. */
export function EditAddressModal({
  initial,
  onClose,
  onSave,
}: {
  initial: CustomerAddress;
  onClose: () => void;
  onSave: (address: CustomerAddress) => Promise<void>;
}) {
  const [draft, setDraft] = useState<CustomerAddress>({ ...initial });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (patch: Partial<CustomerAddress>) =>
    setDraft((prev) => ({ ...prev, ...patch }));
  const countryOptions = COUNTRIES.includes(draft.country)
    ? COUNTRIES
    : [draft.country, ...COUNTRIES];

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    for (const field of ["street", "city", "state", "zipCode", "country"] as const) {
      if (!draft[field].trim()) {
        setError("Please complete every address field.");
        return;
      }
    }
    setSaving(true);
    setError("");
    try {
      await onSave({
        street: draft.street.trim(),
        city: draft.city.trim(),
        state: draft.state.trim(),
        zipCode: draft.zipCode.trim(),
        country: draft.country.trim(),
        isDefault: draft.isDefault,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the address.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={initial.street ? "Edit Address" : "Add Address"}
      subtitle="Update your shipping address"
      icon={<IconPin />}
      onClose={onClose}
    >
      <form onSubmit={save} className="mt-6">
        <div className="space-y-5">
          <div>
            <label className={labelCls} htmlFor="ea-street">Full Address</label>
            <input
              id="ea-street"
              value={draft.street}
              onChange={(e) => set({ street: e.target.value })}
              className="input"
              autoComplete="street-address"
              placeholder="House, street, area"
              required
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="ea-city">City</label>
              <input
                id="ea-city"
                value={draft.city}
                onChange={(e) => set({ city: e.target.value })}
                className="input"
                autoComplete="address-level2"
                required
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ea-state">State / Province</label>
              <input
                id="ea-state"
                value={draft.state}
                onChange={(e) => set({ state: e.target.value })}
                className="input"
                autoComplete="address-level1"
                required
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ea-zip">Zip Code</label>
              <input
                id="ea-zip"
                value={draft.zipCode}
                onChange={(e) => set({ zipCode: e.target.value })}
                className="input"
                autoComplete="postal-code"
                required
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="ea-country">Country</label>
              <CustomSelect
                id="ea-country"
                ariaLabel="Country"
                value={draft.country}
                onChange={(value) => set({ country: value })}
                options={countryOptions.map((country) => ({
                  value: country,
                  label: country,
                }))}
              />
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted">
            <input
              type="checkbox"
              className="chk"
              checked={draft.isDefault}
              onChange={(e) => set({ isDefault: e.target.checked })}
            />
            Set as default address
          </label>
        </div>
        <FormError error={error} />
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <PillButton onClick={onClose}>Cancel</PillButton>
          <PillButton type="submit" solid disabled={saving}>
            {saving ? "Saving…" : initial.street ? "Update Address" : "Add Address"}
          </PillButton>
        </div>
      </form>
    </Modal>
  );
}

/** Change Password: current / new / confirm, eye buttons via the
 *  shared PasswordInput. */
export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { user, expireSession } = useShop();
  const { refreshStats } = useAccount();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (newPassword.length < 6) {
      setError("The new password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }
    if (!user) return;
    setSaving(true);
    try {
      const res = await apiCall<{ message: string }>(
        "PUT",
        "/api/storefront/me/password",
        { currentPassword, newPassword },
        user.token,
      );
      setMessage(res.message || "Your password has been changed.");
      refreshStats();
      setTimeout(onClose, 900);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        // Wrong current password also answers 401 on this endpoint;
        // only a dead session should sign the customer out, and the
        // backend message says which one it was.
        if (!/current password/i.test(err.message)) {
          expireSession();
          return;
        }
      }
      setError(err instanceof Error ? err.message : "Could not change your password.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Change Password"
      subtitle="Keep your account secure"
      icon={<IconLock />}
      onClose={onClose}
    >
      <form onSubmit={save} className="mt-6">
        <div className="space-y-5">
          <div>
            <label className={labelCls} htmlFor="cp-current">Current Password</label>
            <PasswordInput
              id="cp-current"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Enter current password"
              required
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="cp-new">New Password</label>
            <PasswordInput
              id="cp-new"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Enter new password"
              required
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="cp-confirm">Confirm New Password</label>
            <PasswordInput
              id="cp-confirm"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Confirm new password"
              required
            />
          </div>
        </div>
        <FormError error={error} />
        {message && (
          <p className="mt-4 text-sm text-success" role="status">{message}</p>
        )}
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <PillButton onClick={onClose}>Cancel</PillButton>
          <PillButton type="submit" solid disabled={saving}>
            {saving ? "Updating…" : "Change Password"}
          </PillButton>
        </div>
      </form>
    </Modal>
  );
}

/** Delete Account: permanent, password-confirmed. On success the
 *  session is dropped and the customer lands on the home page. */
export function DeleteAccountModal({ onClose }: { onClose: () => void }) {
  const { user, logout } = useShop();
  const router = useRouter();
  const [understood, setUnderstood] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const remove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !understood) return;
    setSaving(true);
    setError("");
    try {
      await apiCall(
        "POST",
        "/api/storefront/me/delete-account",
        { password },
        user.token,
      );
      logout();
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete your account.");
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Delete Account"
      subtitle="This action is permanent and cannot be undone."
      icon={<IconLock />}
      onClose={onClose}
    >
      <form onSubmit={remove} className="mt-6">
        <p className="text-[15px] leading-relaxed text-muted">
          Are you sure you want to delete your account? Your personal data,
          addresses and saved cards will be removed from our system. Past order
          records are kept for accounting, without your personal details.
        </p>
        <div className="mt-5">
          <label className={labelCls} htmlFor="da-password">
            Enter your password to confirm
          </label>
          <PasswordInput
            id="da-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            placeholder="Enter your password"
            required
          />
        </div>
        <label className="mt-5 flex cursor-pointer items-start gap-2.5 text-sm text-muted">
          <input
            type="checkbox"
            className="chk mt-0.5"
            checked={understood}
            onChange={(e) => setUnderstood(e.target.checked)}
          />
          I understand the consequences and want to proceed.
        </label>
        <FormError error={error} />
        <div className="mt-7 flex flex-wrap justify-end gap-3">
          <PillButton onClick={onClose}>Cancel</PillButton>
          <PillButton type="submit" solid danger disabled={saving || !understood || !password}>
            {saving ? "Deleting…" : "Delete Account"}
          </PillButton>
        </div>
      </form>
    </Modal>
  );
}
