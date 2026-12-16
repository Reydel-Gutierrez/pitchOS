import Link from "next/link";
import { clsx } from "clsx";
import { MonitorPlay } from "lucide-react";
import type { Match, Team } from "@/db/schema";
import { fmtDate, fmtTime } from "@/lib/format";
import { TeamCrest } from "./TeamCrest";

/** One fixture as a scoreline row, the layout FotMob and ESPN use for a day's games. */
export function FixtureRow({ match, home, away, tz, leagueSlug, showDate = false }: { match: Match; home: Team; away: Team; tz: string; leagueSlug: string; showDate?: boolean }) {
  const live = match.status === "live";
  const done = match.status === "finished";
  const hs = match.homeScore ?? 0;
  const as = match.awayScore ?? 0;
  const dim = (won: boolean) => (done && !won ? "text-steel" : "");
  return (
    <Link href={`/${leagueSlug}/m/${match.id}`} className="group grid grid-cols-[56px_1fr_auto_1fr] items-center gap-2 px-3 py-3.5 transition hover:bg-mist sm:grid-cols-[72px_1fr_auto_1fr_110px] sm:gap-4 sm:px-5">
      <span className="text-xs sm:text-sm">
        {showDate && match.kickoff && !live && <span className="block text-steel">{fmtDate(match.kickoff, tz, { month: "short", day: "numeric" })}</span>}
        {live ? (
          <span className="inline-flex items-center gap-1 font-medium text-live">
            <span className="size-1.5 rounded-full bg-live animate-pulse-live" /> Live
          </span>
        ) : done ? (
          <span className="font-medium text-steel">FT</span>
        ) : match.status === "postponed" ? (
          <span className="font-medium text-steel">PPD</span>
        ) : (
          <span className="tabular text-steel">{match.kickoff ? fmtTime(match.kickoff, tz) : "TBD"}</span>
        )}
        {match.videoUrl && (
          <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-obsidian" title={done ? "Replay available" : "Stream available"}>
            <MonitorPlay className="size-3" /> {done ? "Replay" : "Stream"}
          </span>
        )}
      </span>
      <span className={clsx("flex min-w-0 items-center justify-end gap-2.5 text-right font-medium", dim(hs > as))}>
        <span className="truncate">{home.name}</span>
        <TeamCrest team={home} size={26} />
      </span>
      <span
        className={clsx(
          "min-w-[68px] px-2 py-1 text-center font-display text-lg tabular",
          live ? "bg-live text-paper" : done ? "bg-obsidian text-paper" : "bg-mist text-steel group-hover:bg-paper",
        )}
      >
        {live || done ? `${hs} – ${as}` : "vs"}
      </span>
      <span className={clsx("flex min-w-0 items-center gap-2.5 font-medium", dim(as > hs))}>
        <TeamCrest team={away} size={26} />
        <span className="truncate">{away.name}</span>
      </span>
      <span className="hidden truncate text-right text-sm text-steel sm:block">{match.venue ?? ""}</span>
    </Link>
  );
}
