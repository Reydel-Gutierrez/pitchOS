import type { Team } from "@/db/schema";

type Props = { team: Pick<Team, "shortName" | "color" | "color2" | "id"> & { logoAssetId?: string | null }; size?: number; className?: string };

/** A generated shield crest in the team's colors, so every club looks great without uploading a logo. */
export function TeamCrest({ team, size = 32, className }: Props) {
  if (team.logoAssetId)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/media/${team.logoAssetId}`} alt="" width={size} height={size} className={className} style={{ objectFit: "contain", flexShrink: 0 }} />
    );
  // Per-size ids: two crests of one team share defs, and a display:none copy would break the clip.
  const gid = `g-${team.id.slice(0, 8)}-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 44"
      className={className}
      aria-hidden
      style={{ flexShrink: 0 }}
    >
      <defs>
        <clipPath id={`c-${gid}`}>
          <path d="M20 1.5 37 7v13.5c0 10.6-7.2 18.6-17 22-9.8-3.4-17-11.4-17-22V7L20 1.5Z" />
        </clipPath>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#c-${gid})`}>
        <rect width="40" height="44" fill={team.color} />
        <path d="M-4 30 44 8v8L-4 38Z" fill={team.color2} opacity="0.9" />
        <rect width="40" height="44" fill={`url(#${gid})`} />
      </g>
      <path
        d="M20 1.5 37 7v13.5c0 10.6-7.2 18.6-17 22-9.8-3.4-17-11.4-17-22V7L20 1.5Z"
        fill="none"
        stroke="rgba(0,0,0,0.12)"
        strokeWidth="1.2"
      />
      <text
        x="20"
        y="25"
        textAnchor="middle"
        fontSize="10.5"
        fontWeight="600"
        fontFamily="var(--font-display), sans-serif"
        fill="#fff"
        stroke="rgba(0,0,0,0.45)"
        strokeWidth="2.4"
        paintOrder="stroke"
        letterSpacing="0.5"
      >
        {team.shortName.slice(0, 3).toUpperCase()}
      </text>
    </svg>
  );
}
