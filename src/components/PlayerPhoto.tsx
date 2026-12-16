import { clsx } from "clsx";
import type { Player, Team } from "@/db/schema";
import { mediaUrl } from "@/lib/media";
import { TeamCrest } from "./TeamCrest";

/** Round headshot with the club crest pinned to the corner, like the big football apps. Falls back to initials in club colors. */
export function PlayerPhoto({ player, team, size = 44, badge = true, className }: { player: Pick<Player, "name" | "photoAssetId">; team: Team; size?: number; badge?: boolean; className?: string }) {
  const src = mediaUrl(player.photoAssetId);
  const initials = player.name
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className={clsx("relative inline-block shrink-0", className)} style={{ width: size, height: size }}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={player.name} width={size} height={size} loading="lazy" className="size-full rounded-full bg-mist object-cover" />
      ) : (
        <span
          className="grid size-full place-items-center rounded-full font-display font-medium"
          style={{ background: team.color, color: team.color2, fontSize: size * 0.36 }}
          aria-label={player.name}
        >
          {initials}
        </span>
      )}
      {badge && (
        <span className="absolute -bottom-0.5 -right-0.5 grid place-items-center rounded-full bg-paper" style={{ width: size * 0.42, height: size * 0.42 }}>
          <TeamCrest team={team} size={Math.round(size * 0.34)} />
        </span>
      )}
    </span>
  );
}
