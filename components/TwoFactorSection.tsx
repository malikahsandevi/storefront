"use client";

// Optional customer two-factor authentication — compact row on the
// settings page; setup/disable happen in a popup (TwoFactorModal)
// so the page never grows. Setup requires the account password.

import { useEffect, useState } from "react";
import { apiCall } from "@/lib/api";
import { PillButton } from "@/components/account/ui";
import { TwoFactorModal } from "@/components/account/popups";
import { IconLock } from "@/components/icons";

export default function TwoFactorSection({ token }: { token: string }) {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    apiCall<{ enabled: boolean }>("GET", "/api/storefront/me/2fa", undefined, token)
      .then((res) => setEnabled(res.enabled))
      .catch(() => setEnabled(false));
  }, [token]);

  if (enabled === null) return null;

  return (
    <div className="mt-6 border-t border-line pt-5">
      <div className="flex flex-wrap items-center gap-4">
        <span className="acct-icon-badge">
          <IconLock />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-cream">Two-Factor Authentication</p>
          <p className="text-[13px] text-muted">
            {enabled
              ? "On — signing in asks for a code from your authenticator app."
              : "Add a second step at sign-in with an authenticator app."}
          </p>
        </div>
        <PillButton onClick={() => setOpen(true)}>
          {enabled ? "Manage" : "Enable"}
        </PillButton>
      </div>
      {open && (
        <TwoFactorModal
          token={token}
          enabled={enabled}
          onChanged={setEnabled}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
