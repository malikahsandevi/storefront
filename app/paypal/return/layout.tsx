import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Confirming your PayPal payment with the store.";

export const metadata: Metadata = {
  title: "Payment",
  description,
  alternates: { canonical: `${SITE_URL}/paypal/return` },
  openGraph: { title: "Payment", description, url: `${SITE_URL}/paypal/return`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
