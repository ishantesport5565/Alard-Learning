"use client";

export type CategoryEmblemKind = "learn" | "practice" | "challenge" | "boss";

interface CategoryEmblemProps {
  kind: CategoryEmblemKind;
  className?: string;
}

export function CategoryEmblem({
  kind,
  className = "h-7 w-7",
}: CategoryEmblemProps) {
  switch (kind) {
    case "learn":
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <rect x="5" y="6" width="22" height="20" rx="4" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="1.75" />
          <path d="M16 6v20M9 12h4M9 17h4M19 12h4" stroke="var(--plot)" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case "practice":
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M8 7h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="1.75" />
          <circle cx="16" cy="16" r="5" fill="var(--card)" stroke="var(--blue-4)" strokeWidth="1.75" />
          <circle cx="16" cy="16" r="2" fill="var(--plot)" />
        </svg>
      );
    case "challenge":
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M7 25L25 7M19 7h6v6M7 7l18 18" stroke="var(--plot)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="16" r="4" fill="var(--blue-1)" stroke="var(--blue-5)" strokeWidth="1.75" />
        </svg>
      );
    case "boss":
      return (
        <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
          <path d="M5 23L7 10l6 5 3-7 3 7 6-5 2 13H5z" fill="var(--blue-2)" stroke="var(--plot)" strokeWidth="1.75" strokeLinejoin="round" />
          <circle cx="16" cy="17" r="2.5" fill="var(--amber)" />
        </svg>
      );
  }
}
