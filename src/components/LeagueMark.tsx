import { clsx } from "clsx";
import { mediaUrl } from "@/lib/media";

type L = { name: string; color: string; logoAssetId: string | null };

/** Two or three letters from the league name: "Sunday Premier League" → "SPL". */
export function leagueInitials(name: string) {
  const words = name
    .replace(/[’']/g, "")
    .split(/[^A-Za-zÀ-ÿ0-9]+/)
    .filter((w) => w && !["the", "of", "de", "la", "el", "and", "s"].includes(w.toLowerCase()));
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words.slice(0, 3).map((w) => w[0]).join("").toUpperCase();
}

/**
 * The league's logo, shown as uploaded (transparent PNG crests look best);
 * leagues without one get a generated crest in their own color, so every league has a mark.
 */
export function LeagueMark({ league, className }: { league: L; className?: string }) {
  const logo = mediaUrl(league.logoAssetId);
  if (logo)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt={`${league.name} logo`} className={clsx("shrink-0 object-contain", className)} />
    );
  const initials = leagueInitials(league.name);
  const id = `lm-${league.color.slice(1)}-${initials}`;
  return (
    <svg viewBox="0 0 120 140" className={clsx("shrink-0", className)} role="img" aria-label={`${league.name} crest`}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={league.color} />
          <stop offset="1" stopColor={league.color} stopOpacity="0.78" />
        </linearGradient>
      </defs>
      <path d="M60 4 112 20v46c0 34-22 56-52 70C30 122 8 100 8 66V20Z" fill={`url(#${id})`} stroke="#fff" strokeWidth="4" />
      <path d="M60 16 101 29v37c0 27-17 45-41 57-24-12-41-30-41-57V29Z" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="m60 30 3.5 7 7.7 1.1-5.6 5.4 1.3 7.6L60 47.5l-6.9 3.6 1.3-7.6-5.6-5.4 7.7-1.1Z" fill="#fff" />
      <text
        x="60"
        y="88"
        textAnchor="middle"
        fill="#fff"
        fontFamily="var(--font-jost), Futura, sans-serif"
        fontWeight="500"
        fontSize={initials.length > 2 ? 30 : 36}
        letterSpacing="1"
      >
        {initials}
      </text>
    </svg>
  );
}
