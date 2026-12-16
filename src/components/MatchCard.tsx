import Link from "next/link";
import { clsx } from "clsx";
import type { Match, Team } from "@/db/schema";
import { TeamCrest } from "./TeamCrest";
import { MonitorPlay } from "lucide-react";
import { StatusPill } from "./StatusPill";
import { fmtDay, fmtTime } from "@/lib/format";

type Props = {
  match: Match;
  home: Team;
  away: Team;
  tz: string;
  leagueSlug: string;
  showDate?: boolean;
  highlightTeamId?: string | null;
};

/** Square, shadowless tile on a soft-mist surface. */
export function MatchCard({ match, home, away, tz, leagueSlug, showDate = true, highlightTeamId }: Props) {
  const done = match.status === "finished" || match.status === "live";
  const hs = match.homeScore ?? 0;
  const as = match.awayScore ?? 0;
  const homeWon = match.status === "finished" && hs > as;
  const awayWon = match.status === "finished" && as > hs;
  return (
    <Link href={`/${leagueSlug}/m/${match.id}`} className="group block min-w-0 bg-mist p-4 transition hover:bg-concrete/70 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2 text-sm text-steel">
        <span className="tabular min-w-0 leading-snug">
          {showDate ? `${fmtDay(match.kickoff, tz)} · ` : ""}
          {match.kickoff ? fmtTime(match.kickoff, tz) : "Time TBD"}
          {match.venue ? ` · ${match.venue}` : ""}
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          {match.videoUrl && (
            <span className="inline-flex items-center gap-1 text-xs font-medium" title={match.status === "finished" ? "Replay available" : "Stream available"}>
              <MonitorPlay className="size-3.5" /> {match.status === "finished" ? "Replay" : "Stream"}
            </span>
          )}
          <StatusPill status={match.status} className="shrink-0" />
        </span>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-center gap-y-3">
        <TeamLine team={home} won={homeWon} faded={awayWon} highlight={highlightTeamId === home.id} />
        <Score value={done ? hs : null} faded={awayWon} />
        <TeamLine team={away} won={awayWon} faded={homeWon} highlight={highlightTeamId === away.id} />
        <Score value={done ? as : null} faded={homeWon} />
      </div>
    </Link>
  );
}

function TeamLine({ team, won, faded, highlight }: { team: Team; won: boolean; faded: boolean; highlight?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <TeamCrest team={team} size={28} />
      <span
        className={clsx(
          "text-base font-medium leading-tight",
          faded ? "text-steel" : "text-obsidian",
          highlight && "underline decoration-2 underline-offset-4",
        )}
      >
        {team.name}
      </span>
      {won && <span className="sr-only">(winner)</span>}
    </div>
  );
}

function Score({ value, faded }: { value: number | null; faded: boolean }) {
  return (
    <span className={clsx("tabular min-w-8 text-right font-display text-2xl font-medium", value === null ? "text-faint" : faded ? "text-steel" : "text-obsidian")}>
      {value ?? "–"}
    </span>
  );
}
