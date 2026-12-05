import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Everything you've saved for later, in one place.";

export const metadata: Metadata = {
  title: "Wishlist",
  description,
  alternates: { canonical: `${SITE_URL}/wishlist` },
  openGraph: { title: "Wishlist", description, url: `${SITE_URL}/wishlist`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
