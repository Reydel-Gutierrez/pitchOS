import Link from "next/link";

export const CREATOR = "Reydel Gutierrez";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "REYS";
export const SITE_FULL_NAME = "REYS Soccer League Management System";
export const SITE_TAGLINE = "Soccer League Management System";

/** Shield outline, the "R" and the ball (a pentagon panel), on a 48 grid. Shared with app/icon.svg. */
export const MARK_SHIELD = "M24 2.5 43.5 9.5v18C43.5 38 35 44.5 24 46.5 13 44.5 4.5 38 4.5 27.5v-18Z";
export const MARK_R = "M12.5 13H23.2a7.2 7.2 0 0 1 3.1 13.7L32 37h-6.1l-5.2-9.6h-2.6V37h-5.6Z M18.1 17.7v5.1h4.9a2.55 2.55 0 0 0 0-5.1Z";
export const MARK_BALL = "M35.5 12.2l3 2.2-1.15 3.5h-3.7l-1.15-3.5z";

/** The REYS mark: a shield with the R and a ball cut out, so it works on any background (takes currentColor). */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <mask id="reys-cut">
        <path d={MARK_SHIELD} fill="#fff" />
        <path d={MARK_R} fill="#000" fillRule="evenodd" />
        <path d={MARK_BALL} fill="#000" />
      </mask>
      <path d={MARK_SHIELD} fill="currentColor" mask="url(#reys-cut)" />
    </svg>
  );
}

/** Mark + REYS wordmark. `full` adds the "Soccer League Management System" line beside it. */
export function Logo({ full = false, href = "/" }: { full?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label={`${SITE_FULL_NAME} home`}>
      <LogoMark className="size-8" />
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
