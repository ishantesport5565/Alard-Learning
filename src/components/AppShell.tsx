"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { MobileNav } from "@/components/MobileNav";
import { OfflineBanner } from "@/components/OfflineBanner";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  if (isHome) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100">
      <main className="mx-auto min-h-screen max-w-2xl px-4 pt-5 pb-24">
        <OfflineBanner />
        {children}
      </main>
      <MobileNav />
    </div>
  );
}
