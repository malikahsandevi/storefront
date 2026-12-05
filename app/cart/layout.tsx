import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Review what's in your cart, apply a coupon and head to checkout.";

export const metadata: Metadata = {
  title: "Cart",
  description,
  alternates: { canonical: `${SITE_URL}/cart` },
  openGraph: { title: "Cart", description, url: `${SITE_URL}/cart`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
