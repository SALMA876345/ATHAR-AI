import type { Metadata } from "next";
import { AuthProvider } from "@/lib/auth-context";
import "./globals.css";

export const metadata: Metadata = {
  title: "ATHAR AI | أثر — Liwa Heritage & Artisan Opportunity Platform",
  description:
    "From seasonal visits to lasting opportunities. Bilingual AI platform empowering local artisans in Liwa, Al Dhafra, Abu Dhabi, UAE.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ivory font-sans text-charcoal antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
