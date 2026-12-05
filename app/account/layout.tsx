import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Your profile, orders, addresses and reviews — all in one place.";

export const metadata: Metadata = {
  title: "My Account",
  description,
  alternates: { canonical: `${SITE_URL}/account` },
  openGraph: { title: "My Account", description, url: `${SITE_URL}/account`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
