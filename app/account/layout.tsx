import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";
import AccountShell from "@/components/account/AccountShell";

const description = "Your profile, orders, addresses and reviews — all in one place.";

export const metadata: Metadata = {
  title: "My Account",
  description,
  alternates: { canonical: `${SITE_URL}/account` },
  openGraph: { title: "My Account", description, url: `${SITE_URL}/account`, type: "website" },
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <AccountShell>{children}</AccountShell>;
}
