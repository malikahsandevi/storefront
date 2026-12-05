import type { Metadata } from "next";
import { SITE_URL } from "@/lib/api";

const description = "Set a new password for your account.";

export const metadata: Metadata = {
  title: "Reset Password",
  description,
  alternates: { canonical: `${SITE_URL}/reset-password` },
  openGraph: { title: "Reset Password", description, url: `${SITE_URL}/reset-password`, type: "website" },
  robots: { index: false, follow: false },
};

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
