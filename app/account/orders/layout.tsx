import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Your orders — what you bought, what it cost, and where each delivery stands.";

export const metadata: Metadata = {
  title: "My Orders",
  description,
  alternates: { canonical: `${SITE_URL}/account/orders` },
  openGraph: { title: "My Orders", description, url: `${SITE_URL}/account/orders`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
