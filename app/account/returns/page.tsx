"use client";

// Returns & Refunds (2026-12-11 redesign): the customer's return
// requests with live status; a still-requested return can be
// cancelled. Data: GET /me/returns, POST /me/returns/:id/cancel.

import { useEffect, useState } from "react";
import Loader from "@/components/Loader";
import { apiCall, ApiError, formatMoney, type MyReturn } from "@/lib/api";
import { useShop } from "@/lib/store";
import { useAccount } from "@/components/account/AccountShell";
import {
  AccountCard,
  CardHead,
  EmptyState,
  PillButton,
  PillLink,
  StatusPill,
  formatDate,
} from "@/components/account/ui";
import { IconArrow, IconReturns } from "@/components/icons";

export default function ReturnsPage() {
  const { user, expireSession } = useShop();
  const { currency } = useAccount();
  const [returns, setReturns] = useState<MyReturn[] | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    apiCall<MyReturn[]>("GET", "/api/storefront/me/returns", undefined, user.token)
      .then(setReturns)
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          expireSession();
        } else {
          setError("Could not load your returns.");
          setReturns([]);
        }
      });
  }, [user, expireSession]);

  const cancel = async (id: string) => {
    if (!user) return;
    setBusyId(id);
    setError("");
    setMessage("");
    try {
      const updated = await apiCall<MyReturn>(
        "POST",
        `/api/storefront/me/returns/${id}/cancel`,
        {},
        user.token,
      );
      setReturns((prev) =>
        prev ? prev.map((r) => (r._id === id ? updated : r)) : prev,
      );
      setConfirmCancel(null);
      setMessage("Return request cancelled.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not cancel this return.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] font-bold leading-tight text-cream">
          Returns &amp; Refunds
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          Track your return requests and refunds
        </p>
      </div>

      <AccountCard>
        <CardHead
          icon={<IconReturns />}
          title="Your Returns"
          subtitle={
            returns
              ? `${returns.length} return request${returns.length === 1 ? "" : "s"}`
              : undefined
          }
          action={
            <PillLink href="/returns">
              Returns Policy <IconArrow className="h-4 w-4" />
            </PillLink>
          }
        />
        {error && (
          <p className="mt-5 text-sm text-danger" role="alert">{error}</p>
        )}
        {message && (
          <p className="mt-5 text-sm text-success" role="status">{message}</p>
        )}
        {returns === null && <Loader label="Loading your returns" />}
        {returns !== null && returns.length === 0 && (
          <EmptyState
            title="No returns yet."
            text="If something is not right with an order, open that order and request a return from there."
            actionHref="/account/orders"
            actionLabel="View My Orders"
          />
        )}
        {returns !== null && returns.length > 0 && (
          <div className="mt-6 space-y-4">
            {returns.map((ret) => (
              <article key={ret._id} className="acct-inner p-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <p className="font-display text-[17px] font-semibold text-cream">
                    Order {ret.orderNumber}
                  </p>
                  <StatusPill status={ret.status} />
                  {ret.createdAt && (
                    <span className="text-[13px] text-muted">
                      Requested {formatDate(ret.createdAt)}
                    </span>
                  )}
                  <span className="ml-auto font-display font-semibold text-cream">
                    {formatMoney(ret.refundAmount, currency)}
                  </span>
                </div>
                <ul className="mt-3 space-y-1 text-sm text-muted">
                  {ret.items.map((item, i) => (
                    <li key={i}>
                      {item.name}
                      {item.variant ? ` (${item.variant})` : ""} × {item.quantity}
                    </li>
                  ))}
                </ul>
                {ret.reason && (
                  <p className="mt-3 text-sm text-muted">
                    <span className="font-medium text-cream">Reason:</span> {ret.reason}
                  </p>
                )}
                {ret.adminNote && (
                  <p className="mt-1.5 text-sm text-muted">
                    <span className="font-medium text-cream">Store note:</span> {ret.adminNote}
                  </p>
                )}
                {ret.refundNote && (
                  <p className="mt-1.5 text-sm text-muted">{ret.refundNote}</p>
                )}
                {ret.status === "requested" && (
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {confirmCancel === ret._id ? (
                      <>
                        <PillButton
                          danger
                          solid
                          onClick={() => void cancel(ret._id)}
                          disabled={busyId === ret._id}
                        >
                          {busyId === ret._id ? "Cancelling…" : "Confirm Cancel"}
                        </PillButton>
                        <PillButton onClick={() => setConfirmCancel(null)}>
                          Keep Return
                        </PillButton>
                      </>
                    ) : (
                      <PillButton danger onClick={() => setConfirmCancel(ret._id)}>
                        Cancel Return
                      </PillButton>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </AccountCard>
    </div>
  );
}
