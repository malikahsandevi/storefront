import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Enter your details, choose how to pay, and place your order.";

export const metadata: Metadata = {
  title: "Checkout",
  description,
  alternates: { canonical: `${SITE_URL}/checkout` },
  openGraph: { title: "Checkout", description, url: `${SITE_URL}/checkout`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
