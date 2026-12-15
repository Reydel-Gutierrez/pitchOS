import Link from "next/link";

export const CREATOR = "Reydel Gutierrez";
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME ?? "PitchOS";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label={`${SITE_NAME} home`}>
      <svg viewBox="0 0 24 24" className="size-7" aria-hidden>
        <circle cx="12" cy="12" r="11" fill="#111" />
        <path d="M12 6.2 15.4 8.7 14.1 12.7H9.9L8.6 8.7Z" fill="#fff" />
        <path d="M12 1v5.2M15.4 8.7l5.3-1.8M14.1 12.7l3.3 4.6M9.9 12.7l-3.3 4.6M8.6 8.7 3.3 6.9" stroke="#fff" strokeWidth="1.2" />
      </svg>
      <span className="font-display text-2xl font-medium leading-none tracking-tight">{SITE_NAME}</span>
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
