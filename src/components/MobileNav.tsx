"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, BookOpen, Home } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/revision", label: "Revision", icon: BookOpen },
  { href: "/weak-topics", label: "Weak Topics", icon: AlertTriangle },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-2xl items-center justify-around px-2 py-2">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
          const isActive =
            href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex min-h-[48px] min-w-[84px] flex-col items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-indigo-500/20 text-cyan-300"
                  : "text-slate-400 hover:text-slate-100"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
