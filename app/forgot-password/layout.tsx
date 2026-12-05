import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Forgot your password? Request a reset link and set a new one.";

export const metadata: Metadata = {
  title: "Forgot Password",
  description,
  alternates: { canonical: `${SITE_URL}/forgot-password` },
  openGraph: { title: "Forgot Password", description, url: `${SITE_URL}/forgot-password`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
