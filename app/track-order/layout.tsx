import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Enter your order number to follow your delivery from the store to your door.";

export const metadata: Metadata = {
  title: "Track Your Order",
  description,
  alternates: { canonical: `${SITE_URL}/track-order` },
  openGraph: { title: "Track Your Order", description, url: `${SITE_URL}/track-order`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
