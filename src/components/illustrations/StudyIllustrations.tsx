"use client";

export type StudyIllustrationKind =
  | "home"
  | "subjects"
  | "chapter_map"
  | "learn"
  | "practice"
  | "challenge"
  | "boss"
  | "victory"
  | "retry"
  | "revision"
  | "weak_topics"
  | "empty_weak"
  | "teacher";

interface StudyIllustrationProps {
  kind: StudyIllustrationKind;
  alt?: string;
  className?: string;
}

export function StudyIllustration({
  kind,
  alt = "",
  className = "h-16 w-16",
}: StudyIllustrationProps) {
  const isDecorative = alt.trim().length === 0;
  const ariaProps = isDecorative
    ? { "aria-hidden": true as const }
    : { role: "img" as const, "aria-label": alt };

  switch (kind) {
    case "home":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <rect x="12" y="16" width="48" height="52" rx="6" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" />
          <path d="M22 16v52" stroke="var(--plot)" strokeWidth="2" />
          <path d="M30 30h20M30 40h16M30 50h12" stroke="var(--blue-4)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M54 58l14-14 4 4-14 14-5 1 1-5z" fill="var(--card)" stroke="var(--plot)" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case "subjects":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <rect x="14" y="42" width="52" height="16" rx="4" fill="var(--blue-2)" stroke="var(--plot)" strokeWidth="2" />
          <rect x="18" y="28" width="44" height="14" rx="4" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" />
          <rect x="24" y="14" width="34" height="14" rx="4" fill="var(--card)" stroke="var(--plot)" strokeWidth="2" />
          <circle cx="52" cy="21" r="2.5" fill="var(--plot)" />
        </svg>
      );
    case "chapter_map":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <path d="M12 22l18-6 20 6 18-6v42l-18 6-20-6-18 6V22z" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 44c6-12 16-6 22-16s10 4 12 12" stroke="var(--blue-4)" strokeWidth="2.5" strokeDasharray="4 3" strokeLinecap="round" />
          <circle cx="24" cy="44" r="4" fill="var(--plot)" />
          <circle cx="58" cy="40" r="4" fill="var(--positive)" />
        </svg>
      );
    case "learn":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <path d="M12 24c10-4 20-2 28 4 8-6 18-8 28-4v36c-10-4-20-2-28 4-8-6-18-8-28-4V24z" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" strokeLinejoin="round" />
          <path d="M40 28v36" stroke="var(--plot)" strokeWidth="2" />
          <circle cx="40" cy="14" r="7" fill="var(--amber-soft)" stroke="var(--amber)" strokeWidth="2" />
        </svg>
      );
    case "practice":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <circle cx="40" cy="40" r="26" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" />
          <circle cx="40" cy="40" r="16" fill="var(--card)" stroke="var(--blue-4)" strokeWidth="2" />
          <circle cx="40" cy="40" r="6" fill="var(--plot)" />
          <path d="M56 24L42 38" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "challenge":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <circle cx="40" cy="44" r="24" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" />
          <path d="M34 14h12M40 14v6" stroke="var(--plot)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M40 44V30M40 44l10 6" stroke="var(--blue-5)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "boss":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <path d="M18 54L14 26l14 10 12-16 12 16 14-10-4 28H18z" fill="var(--blue-2)" stroke="var(--plot)" strokeWidth="2" strokeLinejoin="round" />
          <rect x="18" y="54" width="44" height="8" rx="3" fill="var(--blue-4)" stroke="var(--plot)" strokeWidth="2" />
          <circle cx="40" cy="36" r="4" fill="var(--amber)" />
        </svg>
      );
    case "victory":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <path d="M24 18h32v18c0 10-7 16-16 16s-16-6-16-16V18z" fill="var(--amber-soft)" stroke="var(--amber)" strokeWidth="2" />
          <path d="M24 22h-8c0 10 4 14 8 14M56 22h8c0 10-4 14-8 14" stroke="var(--amber)" strokeWidth="2" strokeLinecap="round" />
          <path d="M40 52v10M28 62h24" stroke="var(--plot)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case "retry":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <rect x="18" y="18" width="44" height="48" rx="6" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" />
          <path d="M30 38a12 12 0 1 1 3 8" stroke="var(--plot)" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M26 42l4-4 5 2" stroke="var(--plot)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "revision":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <rect x="14" y="16" width="38" height="48" rx="5" fill="var(--card)" stroke="var(--plot)" strokeWidth="2" />
          <rect x="38" y="34" width="28" height="28" rx="4" fill="var(--amber-soft)" stroke="var(--amber)" strokeWidth="2" />
          <path d="M22 28h20M22 38h12M44 46h16M44 54h10" stroke="var(--blue-4)" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "weak_topics":
    case "empty_weak":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <path d="M20 34h30v18a12 12 0 0 1-12 12h-6a12 12 0 0 1-12-12V34z" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" />
          <path d="M50 38h6a5 5 0 0 1 0 10h-6" stroke="var(--plot)" strokeWidth="2" />
          <path d="M28 24c0-4 4-4 4-8M38 24c0-4 4-4 4-8" stroke="var(--blue-4)" strokeWidth="2" strokeLinecap="round" />
          {kind === "empty_weak" && (
            <circle cx="54" cy="22" r="8" fill="var(--positive-soft)" stroke="var(--positive)" strokeWidth="2" />
          )}
        </svg>
      );
    case "teacher":
      return (
        <svg viewBox="0 0 80 80" fill="none" className={className} {...ariaProps}>
          <rect x="14" y="20" width="52" height="36" rx="8" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" />
          <path d="M26 56l-6 10 14-10" fill="var(--blue-1)" stroke="var(--plot)" strokeWidth="2" strokeLinejoin="round" />
          <path d="M26 34h28M26 44h18" stroke="var(--blue-5)" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}
