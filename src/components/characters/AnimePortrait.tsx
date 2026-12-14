"use client";

import { useState } from "react";
import type {
  CharacterDefinition,
  CharacterExpression,
} from "@/lib/characters";

interface AnimePortraitProps {
  character: CharacterDefinition;
  expression?: CharacterExpression;
  alt: string;
  className?: string;
}

export function AnimePortrait({
  character,
  expression = "idle",
  alt,
  className = "h-24 w-24",
}: AnimePortraitProps) {
  const customSrc = character.portraits?.[expression]?.trim();
  const [imgFailed, setImgFailed] = useState(false);

  if (customSrc && !imgFailed) {
    return (
      <img
        src={customSrc}
        alt={alt}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`rounded-2xl object-cover ${className}`}
      />
    );
  }

  const accent = character.accent_color || "var(--plot)";
  const variant = character.style_variant;

  // Original anime-style SVG portrait art (consistent line-art style)
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      role="img"
      aria-label={alt}
      className={className}
    >
      <defs>
        <linearGradient id={`bg-${character.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--card)" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="22"
        fill={`url(#bg-${character.id})`}
        stroke={accent}
        strokeWidth="2.5"
      />

      {/* Shoulders / Cloak */}
      <path
        d="M22 114c4-22 18-30 38-30s34 8 38 30"
        fill={
          variant === "shadow_boss"
            ? "#1e1b4b"
            : variant === "masked_rival"
              ? "#0f172a"
              : "#1e293b"
        }
        stroke="var(--ink)"
        strokeWidth="2"
      />
      <path d="M44 86l16 14 16-14" stroke={accent} strokeWidth="2.5" strokeLinejoin="round" />

      {/* Head */}
      <path
        d="M37 48c0-15 10-24 23-24s23 9 23 24c0 16-9 29-23 32-14-3-23-16-23-32z"
        fill="#fde2c8"
        stroke="var(--ink)"
        strokeWidth="2"
      />

      {/* Hair by archetype */}
      {variant === "sorcerer_mentor" && (
        <>
          {/* Spiky white sorcerer hair + blindfold/visor */}
          <path
            d="M32 46L26 24l18 8 10-16 10 14 16-12-4 22 12 6-10 8c-4-12-12-18-24-18s-18 6-22 18z"
            fill="#f1f5f9"
            stroke="var(--ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect
            x="38"
            y="43"
            width="44"
            height="11"
            rx="4"
            fill="#0f172a"
            stroke={accent}
            strokeWidth="1.5"
          />
        </>
      )}

      {variant === "masked_rival" && (
        <>
          {/* Spiky dark-blue hair + headband + lower face mask */}
          <path
            d="M33 48L28 28l16 6 14-14 8 14 16-6-4 20-8-8c-8-4-24-4-32 0z"
            fill="#1e293b"
            stroke="var(--ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="37" y="36" width="46" height="7" rx="2" fill={accent} />
          <path
            d="M38 56c8 3 36 3 44 0-1 14-10 22-22 24-12-2-21-10-22-24z"
            fill="#1e293b"
            stroke="var(--ink)"
            strokeWidth="1.8"
          />
        </>
      )}

      {variant === "shadow_boss" && (
        <>
          {/* Shadow crown + dark spiky hair */}
          <path
            d="M32 50L26 26l14 8 8-14 12 10 12-10 8 14 14-8-6 24z"
            fill="#312e81"
            stroke="var(--ink)"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M42 26l8-10 10 7 10-7 8 10z"
            fill={accent}
            stroke="var(--ink)"
            strokeWidth="1.5"
          />
        </>
      )}

      {/* Eyes (expression-aware) */}
      {variant !== "sorcerer_mentor" && (
        <>
          {expression === "hit" || expression === "lose" ? (
            <>
              <path d="M44 48l7 4-7 4" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
              <path d="M76 48l-7 4 7 4" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse
                cx="48"
                cy="51"
                rx="4.2"
                ry={expression === "happy" || expression === "win" ? 3 : 4}
                fill={variant === "shadow_boss" ? "#f43f5e" : accent}
              />
              <ellipse
                cx="72"
                cy="51"
                rx="4.2"
                ry={expression === "happy" || expression === "win" ? 3 : 4}
                fill={variant === "shadow_boss" ? "#f43f5e" : accent}
              />
              <circle cx="49" cy="50" r="1.4" fill="#ffffff" />
              <circle cx="73" cy="50" r="1.4" fill="#ffffff" />
            </>
          )}
        </>
      )}

      {/* Mouth (only when unmasked) */}
      {variant !== "masked_rival" && (
        <>
          {expression === "happy" || expression === "win" ? (
            <path d="M52 65c4 5 12 5 16 0" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
          ) : expression === "hit" || expression === "lose" ? (
            <path d="M53 68c3-3 11-3 14 0" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
          ) : (
            <path d="M54 66h12" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
          )}
        </>
      )}

      {/* Hit / Win spark accent */}
      {(expression === "happy" || expression === "win") && (
        <path d="M95 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="var(--amber)" />
      )}
      {expression === "hit" && (
        <path d="M22 22l8 8M30 22l-8 8" stroke="#f43f5e" strokeWidth="2.5" strokeLinecap="round" />
      )}
    </svg>
  );
}
