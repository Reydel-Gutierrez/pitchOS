import Link from "next/link";
import { crestSvg, markSvg } from "./brand";

export const CREATOR = "Reydel Gutierrez";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "REYS";
export const SITE_FULL_NAME = "REYS Soccer League Management System";
export const SITE_TAGLINE = "Soccer League Management System";

/**
 * Compact REYS mark (ring + R) for small spots like the header and favicon. `mono` draws it in
 * currentColor for dark or tinted backgrounds. Artwork lives in brand.ts (static, no user input).
 */
export function LogoMark({ className = "size-8", mono = false }: { className?: string; mono?: boolean }) {
  return <span className={`inline-block shrink-0 [&>svg]:h-full [&>svg]:w-full ${className}`} dangerouslySetInnerHTML={{ __html: markSvg({ mono }) }} />;
}

/** Full REYS crest (ring lettering, REYS, EST. 2026). Use at 96px and up, where the lettering reads. */
export function Crest({ className = "size-32", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <span
      className={`inline-block shrink-0 [&>svg]:h-full [&>svg]:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: crestSvg({ onDark, title: SITE_FULL_NAME }) }}
    />
  );
}

/** Full crest + REYS wordmark. `full` adds the "Soccer League Management System" line beside it. */
export function Logo({ full = false, href = "/" }: { full?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-3" aria-label={`${SITE_FULL_NAME} home`}>
      <Crest className="size-14 md:size-16" />
      <span className="font-display text-2xl font-medium leading-none tracking-[0.06em]">{SITE_NAME}</span>
      {full && (
        <span className="hidden border-l border-concrete pl-3 text-[10px] font-medium uppercase leading-[1.25] tracking-[0.14em] text-steel sm:block">
          Soccer league
          <br />
          management system
        </span>
      )}
    </Link>
  );
}

/** Decorative pitch markings used in dark hero sections. */
export function PitchLines({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="40" y="40" width="1120" height="520" />
      <line x1="600" y1="40" x2="600" y2="560" />
      <circle cx="600" cy="300" r="90" />
      <circle cx="600" cy="300" r="3" fill="currentColor" />
      <rect x="40" y="170" width="150" height="260" />
      <rect x="40" y="235" width="55" height="130" />
      <rect x="1010" y="170" width="150" height="260" />
      <rect x="1105" y="235" width="55" height="130" />
      <path d="M190 245a70 70 0 0 1 0 110M1010 245a70 70 0 0 0 0 110" />
    </svg>
  );
}
