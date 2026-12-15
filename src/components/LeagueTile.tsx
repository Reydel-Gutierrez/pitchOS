import Link from "next/link";
import type { LeagueCard } from "@/lib/data";
import { mediaUrl } from "@/lib/media";
import { PitchLines } from "./Logo";

/** A league in the platform gallery: its banner and logo carry the color, the frame stays monochrome. */
export function LeagueTile({ league }: { league: LeagueCard }) {
  const banner = mediaUrl(league.bannerAssetId);
  const logo = mediaUrl(league.logoAssetId);
  return (
    <Link href={`/${league.slug}`} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden bg-obsidian text-paper">
        {banner ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <PitchLines className="absolute inset-0 h-full w-full text-paper/[0.08] transition duration-700 group-hover:scale-105" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1" style={{ background: league.color }} />
        {league.liveCount > 0 && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-live px-2.5 py-0.5 text-xs font-medium">
            <span className="size-1.5 rounded-full bg-paper animate-pulse-live" /> {league.liveCount} live
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 p-5">
          {logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" className="size-12 shrink-0 bg-paper object-contain p-1" />
          )}
          <p className="display text-3xl">{league.name}</p>
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-3 pt-3">
        <p className="font-medium">{league.city ?? league.location ?? "—"}</p>
        <p className="text-sm text-steel">
          {league.seasonName ? `${league.seasonName} · ` : ""}
          {league.teamCount} teams
        </p>
      </div>
    </Link>
  );
}
