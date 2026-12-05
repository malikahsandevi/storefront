import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Create an account to track orders, save favourites and check out faster.";

export const metadata: Metadata = {
  title: "Create Account",
  description,
  alternates: { canonical: `${SITE_URL}/register` },
  openGraph: { title: "Create Account", description, url: `${SITE_URL}/register`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
