import type { Metadata, Viewport } from "next";
import { MobileNav } from "@/components/MobileNav";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { LanguageProvider } from "@/lib/language";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alard Learning — B.Tech Exam Prep",
  description:
    "Mobile-first B.Tech Sem-1 exam prep game, simple explanations, short topic videos, and AI teacher.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Alard Learning",
  },
};

export const viewport: Viewport = {
  themeColor: "#090d16",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#090d16] text-slate-100 antialiased">
        <LanguageProvider>
          <ServiceWorkerRegistrar />
          <main className="mx-auto min-h-screen max-w-2xl px-4 pt-5 pb-24">
            <OfflineBanner />
            {children}
          </main>
          <MobileNav />
        </LanguageProvider>
      </body>
    </html>
  );
}
