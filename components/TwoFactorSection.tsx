"use client";

// Optional customer two-factor authentication (account popup,
// Security area). Setup shows a QR + secret for any authenticator
// app; a live code enables it and reveals one-time recovery codes.
// Disabling requires the account password.

import { useEffect, useState } from "react";
import { apiCall } from "@/lib/api";
import PasswordInput from "@/components/PasswordInput";

export default function TwoFactorSection({ token }: { token: string }) {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [disablePassword, setDisablePassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    apiCall<{ enabled: boolean }>("GET", "/api/storefront/me/2fa", undefined, token)
      .then((res) => setEnabled(res.enabled))
      .catch(() => setEnabled(false));
  }, [token]);

  const startSetup = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await apiCall<{ secret: string; qrCode: string }>(
        "POST",
        "/api/storefront/me/2fa/setup",
        {},
        token,
      );
      setSecret(res.secret);
      setQrCode(res.qrCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start setup.");
    } finally {
      setBusy(false);
    }
  };

  const enable = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await apiCall<{ enabled: boolean; recoveryCodes: string[] }>(
        "POST",
        "/api/storefront/me/2fa/enable",
        { code: code.trim() },
        token,
      );
      setEnabled(true);
      setRecoveryCodes(res.recoveryCodes || []);
      setQrCode("");
      setSecret("");
      setCode("");
      setMessage("Two-factor authentication is on.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid code.");
    } finally {
      setBusy(false);
    }
  };

  const disable = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await apiCall(
        "POST",
        "/api/storefront/me/2fa/disable",
        { password: disablePassword },
        token,
      );
      setEnabled(false);
      setRecoveryCodes([]);
      setDisablePassword("");
      setMessage("Two-factor authentication is off.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not turn it off.");
    } finally {
      setBusy(false);
    }
  };

  if (enabled === null) return null;

  return (
    <div className="mt-8 border-t border-line pt-6">
      <h3 className="font-display text-[17px] font-semibold text-cream">
        Two-Factor Authentication
      </h3>
      <p className="mt-1 text-sm text-muted">
        {enabled
          ? "On — signing in asks for a code from your authenticator app."
          : "Add a second step at sign-in with an authenticator app."}
      </p>

      {!enabled && !qrCode && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void startSetup()}
          className="btn btn--primary btn--sm mt-4 disabled:opacity-60"
        >
          {busy ? "Starting…" : "Set Up Two-Factor Authentication"}
        </button>
      )}

      {!enabled && qrCode && (
        <form onSubmit={enable} className="mt-4 space-y-4">
          <div className="flex flex-wrap items-start gap-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrCode}
              alt="Two-factor setup QR code"
              width={160}
              height={160}
              className="rounded-lg bg-white p-2"
            />
            <div className="min-w-[220px] flex-1">
              <p className="text-sm text-muted">
                Scan with your authenticator app, or enter this key manually:
              </p>
              <p className="mt-1 break-all font-mono text-sm text-cream">{secret}</p>
              <label htmlFor="ac-2fa-code" className="flabel mt-4">
                Verification code *
              </label>
              <input
                id="ac-2fa-code"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="input"
                placeholder="123456"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="btn btn--primary btn--sm disabled:opacity-60"
            >
              {busy ? "Verifying…" : "Turn On"}
            </button>
          </div>
        </form>
      )}

      {recoveryCodes.length > 0 && (
        <div className="mt-4 rounded-lg border border-line p-4">
          <p className="text-sm font-semibold text-cream">
            Save these recovery codes — each works once if you lose your phone.
            They will not be shown again.
          </p>
          <ul className="mt-2 grid grid-cols-2 gap-1 font-mono text-sm text-muted sm:grid-cols-3">
            {recoveryCodes.map((recovery) => (
              <li key={recovery}>{recovery}</li>
            ))}
          </ul>
        </div>
      )}

      {enabled && (
        <form onSubmit={disable} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <label htmlFor="ac-2fa-password" className="flabel">
              Account password to turn off
            </label>
            <PasswordInput
              id="ac-2fa-password"
              value={disablePassword}
              onChange={(e) => setDisablePassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Enter your password"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !disablePassword}
            className="btn btn--sm disabled:opacity-60"
          >
            {busy ? "Turning off…" : "Turn Off"}
          </button>
        </form>
      )}

      {error && (
        <p className="mt-4 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="mt-4 text-sm text-success" role="status">
          {message}
        </p>
      )}
    </div>
  );
}
