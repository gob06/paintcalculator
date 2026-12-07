import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Paint Estimator",
    template: "%s | Paint Estimator",
  },
  description: "Mobile-first construction paint estimates with live litres, cans and cost.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <SiteHeader />
        <main className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-8">{children}</main>
      </body>
    </html>
  );
}
