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
    <Link href={`/${leagueSlug}/m/${match.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2.5 px-3 py-3.5 transition hover:bg-mist sm:grid-cols-[72px_minmax(0,1fr)_auto_minmax(0,1fr)_110px] sm:gap-4 sm:px-5">
      {/* Phones: status and time get their own line, so team names keep the full width. */}
      <span className="col-span-3 flex items-center gap-x-3 text-xs sm:col-span-1 sm:block sm:text-sm">
        {showDate && match.kickoff && !live && <span className="text-steel sm:block">{fmtDate(match.kickoff, tz, { month: "short", day: "numeric" })}</span>}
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
          <span className="flex items-center gap-1 text-[11px] font-medium text-obsidian sm:mt-0.5" title={done ? "Replay available" : "Stream available"}>
            <MonitorPlay className="size-3" /> {done ? "Replay" : "Stream"}
          </span>
        )}
        {match.venue && <span className="ml-auto truncate text-steel sm:hidden">{match.venue}</span>}
      </span>
      <span className={clsx("flex min-w-0 flex-col-reverse items-center gap-1.5 text-center text-sm font-medium leading-tight sm:flex-row sm:justify-end sm:gap-2.5 sm:text-right sm:text-base", dim(hs > as))}>
        <span className="text-balance">{home.name}</span>
        <TeamCrest team={home} size={26} />
      </span>
      <span
        className={clsx(
          "min-w-[64px] self-center px-2 py-1 text-center font-display text-lg tabular",
          live ? "bg-live text-paper" : done ? "bg-obsidian text-paper" : "bg-mist text-steel group-hover:bg-paper",
        )}
      >
        {live || done ? `${hs} – ${as}` : "vs"}
      </span>
      <span className={clsx("flex min-w-0 flex-col items-center gap-1.5 text-center text-sm font-medium leading-tight sm:flex-row sm:gap-2.5 sm:text-left sm:text-base", dim(as > hs))}>
        <TeamCrest team={away} size={26} />
        <span className="text-balance">{away.name}</span>
      </span>
      <span className="hidden truncate text-right text-sm text-steel sm:block">{match.venue ?? ""}</span>
    </Link>
  );
}
