"use client";

// Shared building blocks for the redesigned customer account area:
// cards with icon-badge headers, pill actions, status pills and
// toggles — reference layout, site theme tokens only.

import Link from "next/link";
import type { ReactNode } from "react";

export function AccountCard({
  children,
  className = "",
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={`acct-card ${className}`}>
      {children}
    </section>
  );
}

export function CardHead({
  icon,
  title,
  subtitle,
  action,
  tone,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  action?: ReactNode;
  tone?: "teal" | "danger";
}) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <span className={`acct-icon-badge ${tone ? `acct-icon-badge--${tone}` : ""}`}>
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-[19px] font-semibold leading-snug text-cream">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-[13.5px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function PillLink({
  href,
  children,
  solid = false,
}: {
  href: string;
  children: ReactNode;
  solid?: boolean;
}) {
  return (
    <Link href={href} className={`acct-pill-btn ${solid ? "acct-pill-btn--solid" : ""}`}>
      {children}
    </Link>
  );
}

export function PillButton({
  onClick,
  children,
  solid = false,
  danger = false,
  disabled = false,
  type = "button",
}: {
  onClick?: () => void;
  children: ReactNode;
  solid?: boolean;
  danger?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  const tone = danger
    ? solid
      ? "acct-pill-btn--danger-solid"
      : "acct-pill-btn--danger"
    : solid
      ? "acct-pill-btn--solid"
      : "";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`acct-pill-btn ${tone}`}
    >
      {children}
    </button>
  );
}

export function statusTone(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("deliver") || s.includes("complete") || s.includes("approved") || s.includes("received"))
    return "mk-status--success";
  if (
    s.includes("cancel") ||
    s.includes("refund") ||
    s.includes("fail") ||
    s.includes("reject")
  )
    return "mk-status--danger";
  if (s.includes("pending") || s.includes("requested")) return "mk-status--neutral";
  return "mk-status--progress";
}

export function StatusPill({ status }: { status: string }) {
  return <span className={`mk-status ${statusTone(status)}`}>{status}</span>;
}

export function Toggle({
  pressed,
  onToggle,
  label,
  disabled = false,
}: {
  pressed: boolean;
  onToggle: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className="acct-toggle"
    />
  );
}

export function EmptyState({
  title,
  text,
  actionHref,
  actionLabel,
}: {
  title: string;
  text: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="py-6 text-center">
      <p className="font-display text-[18px] font-semibold text-cream">{title}</p>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">{text}</p>
      {actionHref && actionLabel && (
        <Link href={actionHref} className="btn btn--primary btn--sm mt-5">
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function AvatarCircle({
  name,
  avatar,
  size = 72,
}: {
  name: string;
  avatar?: string;
  size?: number;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  if (avatar && !avatar.endsWith("default-avatar.png")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatar}
        alt={name}
        loading="lazy"
        width={size}
        height={size}
        className="flex-none rounded-full object-cover"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden
      className="flex flex-none items-center justify-center rounded-full font-display font-semibold text-white"
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: "var(--grad-btn)",
      }}
    >
      {initials || "?"}
    </span>
  );
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
