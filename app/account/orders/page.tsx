"use client";

// My Orders (2026-12-11 redesign): every order in the account
// shell, as a table with status pills. Data: GET /me/orders.

import Link from "next/link";
import Loader from "@/components/Loader";
import { useEffect, useState } from "react";
import { apiCall, ApiError, formatMoney, type MyOrder } from "@/lib/api";
import { useShop } from "@/lib/store";
import { useAccount } from "@/components/account/AccountShell";
import {
  AccountCard,
  CardHead,
  EmptyState,
  PillLink,
  StatusPill,
  formatDate,
} from "@/components/account/ui";
import { IconArrow, IconBox } from "@/components/icons";

export default function MyOrdersPage() {
  const { user, expireSession } = useShop();
  const { currency } = useAccount();
  const [orders, setOrders] = useState<MyOrder[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    apiCall<MyOrder[]>("GET", "/api/storefront/me/orders", undefined, user.token)
      .then(setOrders)
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          expireSession();
        } else {
          setError("Could not load your orders.");
        }
      });
  }, [user, expireSession]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] font-bold leading-tight text-cream">
          My Orders
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          View and track all of your orders.
        </p>
      </div>

      <AccountCard>
        <CardHead
          icon={<IconBox />}
          title="Order History"
          subtitle={
            orders ? `${orders.length} order${orders.length === 1 ? "" : "s"} placed` : undefined
          }
        />
        {error && (
          <p className="mt-5 text-sm text-danger" role="alert">{error}</p>
        )}
        {orders === null && !error && (
          <Loader label="Loading your orders" />
        )}
        {orders !== null && orders.length === 0 && (
          <EmptyState
            title="You have not placed any orders yet."
            text="When you place an order it will appear here with its live status."
            actionHref="/shop"
            actionLabel="Start Shopping"
          />
        )}
        {orders !== null && orders.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="acct-table min-w-[640px]">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Date</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order._id}>
                    <td>
                      <Link
                        href={`/account/orders/${order._id}`}
                        className="flex items-center gap-3 font-display font-semibold text-cream hover:text-primary"
                      >
                        {order.items[0]?.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={order.items[0].image}
                            alt=""
                            loading="lazy"
                            className="h-11 w-11 flex-none rounded-lg object-cover"
                          />
                        ) : (
                          <span className="flex h-11 w-11 flex-none items-center justify-center rounded-lg bg-primary/15 font-display text-primary">
                            {(order.items[0]?.name || order.orderNumber).charAt(0)}
                          </span>
                        )}
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td className="text-muted">{formatDate(order.createdAt)}</td>
                    <td className="text-muted">
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)}
                    </td>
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
    </div>
  );
}
