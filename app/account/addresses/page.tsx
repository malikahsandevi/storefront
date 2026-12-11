"use client";

// Addresses (2026-12-11 redesign): the saved address book with
// add / edit / delete / set-default. Saves replace the whole list
// through PUT /api/storefront/me — the exact contract the old
// account page used.

import { useState } from "react";
import Loader from "@/components/Loader";
import {
  apiCall,
  ApiError,
  type CustomerAddress,
  type CustomerProfile,
} from "@/lib/api";
import { useShop } from "@/lib/store";
import { useAccount } from "@/components/account/AccountShell";
import {
  AccountCard,
  CardHead,
  EmptyState,
  PillButton,
} from "@/components/account/ui";
import { EditAddressModal } from "@/components/account/popups";
import { IconHome, IconPin } from "@/components/icons";

const emptyAddress: CustomerAddress = {
  street: "",
  city: "",
  state: "",
  zipCode: "",
  country: "Pakistan",
  isDefault: false,
};

export default function AddressesPage() {
  const { user, expireSession } = useShop();
  const { profile, setProfile } = useAccount();
  const [editing, setEditing] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  if (!profile) {
    return <Loader label="Loading your addresses" />;
  }

  const saveList = async (addresses: CustomerAddress[], doneMessage: string) => {
    if (!user) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const updated = await apiCall<CustomerProfile>(
        "PUT",
        "/api/storefront/me",
        {
          firstName: profile.firstName,
          lastName: profile.lastName,
          phone: profile.phone,
          addresses,
        },
        user.token,
      );
      setProfile(updated);
      setMessage(doneMessage);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
        expireSession();
        throw new Error("Your session has expired. Please sign in again.");
      }
      const messageText =
        err instanceof Error ? err.message : "Could not save your addresses.";
      setError(messageText);
      throw new Error(messageText);
    } finally {
      setBusy(false);
    }
  };

  const withSingleDefault = (list: CustomerAddress[], defaultIndex: number) =>
    list.map((a, i) => ({ ...a, isDefault: i === defaultIndex }));

  const handleSave = async (index: number | null, address: CustomerAddress) => {
    let list =
      index === null
        ? [...profile.addresses, address]
        : profile.addresses.map((a, i) => (i === index ? address : a));
    if (address.isDefault) {
      list = withSingleDefault(list, index === null ? list.length - 1 : index);
    } else if (list.length > 0 && !list.some((a) => a.isDefault)) {
      list = withSingleDefault(list, 0);
    }
    await saveList(list, index === null ? "Address added." : "Address updated.");
  };

  const remove = async (index: number) => {
    let list = profile.addresses.filter((_, i) => i !== index);
    if (list.length > 0 && !list.some((a) => a.isDefault)) {
      list = withSingleDefault(list, 0);
    }
    setConfirmDelete(null);
    await saveList(list, "Address removed.").catch(() => {});
  };

  const makeDefault = async (index: number) => {
    await saveList(withSingleDefault(profile.addresses, index), "Default address updated.").catch(
      () => {},
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] font-bold leading-tight text-cream">
          Addresses
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Manage your shipping addresses
        </p>
      </div>

      <AccountCard>
        <CardHead
          icon={<IconPin />}
          title="Saved Addresses"
          subtitle={`${profile.addresses.length} address${profile.addresses.length === 1 ? "" : "es"} saved`}
          action={
            <PillButton solid onClick={() => setAdding(true)}>
              + Add New Address
            </PillButton>
          }
        />

        {error && (
          <p className="mt-5 text-sm text-danger" role="alert">{error}</p>
        )}
        {message && (
          <p className="mt-5 text-sm text-success" role="status">{message}</p>
        )}

        {profile.addresses.length === 0 && (
          <EmptyState
            title="No saved addresses yet."
            text="Add an address to check out faster next time."
          />
        )}

        {profile.addresses.length > 0 && (
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            {profile.addresses.map((address, i) => (
              <article
                key={`${address.street}-${i}`}
                className="acct-inner relative p-5"
              >
                <div className="flex items-start gap-4">
                  <span className="acct-icon-badge acct-icon-badge--teal">
                    <IconHome />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug text-cream">{address.street}</p>
                    <p className="mt-0.5 text-sm text-muted">
                      {[address.city, address.state, address.zipCode]
                        .filter(Boolean)
                        .join(", ")}
                      {address.country ? `, ${address.country}` : ""}
                    </p>
                    {address.isDefault && (
                      <span className="acct-tier absolute right-4 top-4">★ Default</span>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <PillButton onClick={() => setEditing(i)} disabled={busy}>
                    Edit
                  </PillButton>
                  {!address.isDefault && (
                    <PillButton onClick={() => void makeDefault(i)} disabled={busy}>
                      Set as Default
                    </PillButton>
                  )}
                  {confirmDelete === i ? (
                    <>
                      <PillButton danger solid onClick={() => void remove(i)} disabled={busy}>
                        Confirm Delete
                      </PillButton>
                      <PillButton onClick={() => setConfirmDelete(null)}>Keep</PillButton>
                    </>
                  ) : (
                    <PillButton danger onClick={() => setConfirmDelete(i)} disabled={busy}>
                      Delete
                    </PillButton>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </AccountCard>

      {adding && (
        <EditAddressModal
          initial={{ ...emptyAddress, isDefault: profile.addresses.length === 0 }}
          onClose={() => setAdding(false)}
          onSave={(address) => handleSave(null, address)}
        />
      )}
      {editing !== null && profile.addresses[editing] && (
        <EditAddressModal
          initial={profile.addresses[editing]}
          onClose={() => setEditing(null)}
          onSave={(address) => handleSave(editing, address)}
        />
      )}
    </div>
  );
}
