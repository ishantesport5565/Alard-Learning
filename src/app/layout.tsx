import type { Metadata, Viewport } from "next";
import { MobileNav } from "@/components/MobileNav";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ServiceWorkerRegistrar } from "@/components/ServiceWorkerRegistrar";
import { LanguageProvider } from "@/lib/language";
import { SettingsProvider } from "@/lib/settings";
import { AudioManagerProvider } from "@/lib/tts/audioManager";
import "./globals.css";

export const metadata: Metadata = {
  title: "Alard Learning — B.Tech Exam Prep",
  description:
    "Mobile-first B.Tech Sem-1 exam prep game, simple explanations, short topic videos, and AI teacher Om.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Alard Learning",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f1220",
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
    <html lang="en" className="dark" data-theme="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono&family=Noto+Sans+Devanagari:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased">
        <SettingsProvider>
          <LanguageProvider>
            <AudioManagerProvider>
              <ServiceWorkerRegistrar />
              <main className="mx-auto min-h-screen max-w-6xl px-4 pt-5 pb-24">
                <OfflineBanner />
                {children}
              </main>
              <MobileNav />
            </AudioManagerProvider>
          </LanguageProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
