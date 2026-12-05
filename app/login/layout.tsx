import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Sign in to track orders, manage your wishlist and check out faster.";

export const metadata: Metadata = {
  title: "Sign In",
  description,
  alternates: { canonical: `${SITE_URL}/login` },
  openGraph: { title: "Sign In", description, url: `${SITE_URL}/login`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
