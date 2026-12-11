"use client";

// Help & Support (2026-12-11 redesign): the store's real contact
// details from its config (nothing invented — empty channels are
// simply not shown), policy links and common questions.

import Link from "next/link";
import { storeAddressLines, whatsAppUrl } from "@/lib/api";
import { useAccount } from "@/components/account/AccountShell";
import { AccountCard, CardHead } from "@/components/account/ui";
import Faq from "@/components/Faq";
import {
  IconArrow,
  IconBox,
  IconMail,
  IconPhone,
  IconPin,
  IconReturns,
  IconShield,
  IconSupport,
  IconWhatsApp,
} from "@/components/icons";

export default function HelpPage() {
  const { config } = useAccount();
  const whatsapp = config ? whatsAppUrl(config.whatsapp || config.phone) : null;
  const addressLines = config ? storeAddressLines(config) : [];
  const storeName = config?.storeName || "the store";

  const contactCards = [
    config?.contactEmail
      ? {
          icon: IconMail,
          title: "Email Us",
          text: config.contactEmail,
          href: `mailto:${config.contactEmail}`,
          action: "Send Email",
        }
      : null,
    config?.phone
      ? {
          icon: IconPhone,
          title: "Call Us",
          text: config.phone,
          href: `tel:${config.phone.replace(/\s/g, "")}`,
          action: "Call Now",
        }
      : null,
    whatsapp
      ? {
          icon: IconWhatsApp,
          title: "WhatsApp",
          text: config?.whatsapp || config?.phone || "",
          href: whatsapp,
          action: "Chat on WhatsApp",
        }
      : null,
    addressLines.length > 0
      ? {
          icon: IconPin,
          title: "Visit Us",
          text: addressLines.join(", "),
          href: "",
          action: "",
        }
      : null,
  ].filter(Boolean) as {
    icon: typeof IconMail;
    title: string;
    text: string;
    href: string;
    action: string;
  }[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-[32px] font-bold leading-tight text-cream">
          Help &amp; Support
        </h1>
        <p className="mt-1 text-[15px] text-muted">
          We are here to help with orders, returns and your account
          {config?.workingHours ? ` · ${config.workingHours}` : ""}
        </p>
      </div>

      <AccountCard>
        <CardHead
          icon={<IconSupport />}
          title="Contact Us"
          subtitle={`Reach ${storeName} through any of these channels`}
        />
        {contactCards.length === 0 && (
          <p className="mt-5 text-sm text-muted">
            Contact details have not been published yet. In the meantime, your
            orders and returns can be managed from this account area.
          </p>
        )}
        {contactCards.length > 0 && (
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {contactCards.map((card) => {
              const Icon = card.icon;
              return (
                <div key={card.title} className="rounded-2xl border border-line p-5">
                  <span className="acct-icon-badge">
                    <Icon />
                  </span>
                  <p className="mt-3.5 font-display text-[17px] font-semibold text-cream">
                    {card.title}
                  </p>
                  <p className="mt-1 break-words text-sm text-muted">{card.text}</p>
                  {card.href && (
                    <a
                      href={card.href}
                      target={card.href.startsWith("http") ? "_blank" : undefined}
                      rel={card.href.startsWith("http") ? "noreferrer" : undefined}
                      className="acct-pill-btn mt-4"
                    >
                      {card.action} <IconArrow className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </AccountCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <AccountCard>
          <CardHead
            icon={<IconBox />}
            title="Orders &amp; Delivery"
            subtitle="Track and manage your orders"
          />
          <div className="mt-5 space-y-3">
            {[
              { href: "/account/orders", label: "My Orders" },
              { href: "/track-order", label: "Track an Order" },
              { href: "/account/returns", label: "Returns & Refunds" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3.5 text-[14.5px] font-medium text-cream transition hover:border-[var(--sf-primary)]"
              >
                <span className="flex-1">{link.label}</span>
                <IconArrow className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        </AccountCard>

        <AccountCard>
          <CardHead
            icon={<IconShield />}
            title="Policies"
            subtitle="How the store handles returns and your data"
            tone="teal"
          />
          <div className="mt-5 space-y-3">
            {[
              { href: "/returns", label: "Returns & Refunds Policy", icon: IconReturns },
              { href: "/privacy", label: "Privacy Policy", icon: IconShield },
              { href: "/terms", label: "Terms of Service", icon: IconBox },
              { href: "/about", label: "About the Store", icon: IconSupport },
            ].map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3.5 text-[14.5px] font-medium text-cream transition hover:border-[var(--sf-primary)]"
                >
                  <Icon className="h-5 w-5 flex-none text-[var(--sf-primary)]" />
                  <span className="flex-1">{link.label}</span>
                  <IconArrow className="h-4 w-4 text-muted" />
                </Link>
              );
            })}
          </div>
        </AccountCard>
      </div>

      <AccountCard>
        <CardHead
          icon={<IconSupport />}
          title="Common Questions"
          subtitle="Quick answers about shopping with us"
        />
        <div className="mt-4">
          <Faq
            items={[
              {
                q: "How do I track my order?",
                a: "Open My Orders in this account area and choose View Details on the order — its live status and courier tracking (once shipped) are shown there. Guests can use the Track Order page with their order number.",
              },
              {
                q: "How do I return an item?",
                a: "Open the delivered order from My Orders and request a return from that page. You can follow the request under Returns & Refunds here, and the full rules are on the Returns & Refunds Policy page.",
              },
              {
                q: "How do I change my password or turn on two-factor authentication?",
                a: "Both live under Account Settings: Change Password for your password, and Privacy & Security for two-factor authentication with an authenticator app.",
              },
              {
                q: "Are my saved cards safe?",
                a: "We never store your full card number. A saved card keeps only its brand, last 4 digits and expiry date, and the number you type never leaves your browser.",
              },
            ]}
          />
        </div>
      </AccountCard>
    </div>
  );
}
