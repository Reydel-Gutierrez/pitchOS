import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import type { Match, Team } from "@/db/schema";
import { bumpScore, setMatchStatus } from "@/app/(platform)/manage/actions";
import { TeamCrest } from "./TeamCrest";
import { StatusPill } from "./StatusPill";
import { fmtDay, fmtTime } from "@/lib/format";

/** Big, thumb-friendly score controls for match day on a phone. */
export function QuickScore({ match, home, away, tz }: { match: Match; home: Team; away: Team; tz: string }) {
  return (
    <div className="bg-mist p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2 text-sm text-steel">
        <span className="truncate">
          MD {match.round} · {fmtDay(match.kickoff, tz)} · {fmtTime(match.kickoff, tz)}
          {match.venue ? ` · ${match.venue}` : ""}
        </span>
        <StatusPill status={match.status} />
      </div>
      {[["home", home, match.homeScore] as const, ["away", away, match.awayScore] as const].map(([side, team, score]) => (
        <div key={side} className="flex items-center gap-3 py-1.5">
          <TeamCrest team={team} size={28} />
          <span className="min-w-0 flex-1 font-medium leading-tight">{team.name}</span>
          <form action={bumpScore}>
            <input type="hidden" name="matchId" value={match.id} />
            <input type="hidden" name="side" value={side} />
            <input type="hidden" name="delta" value="-1" />
            <button className="grid size-10 place-items-center rounded-full border border-concrete bg-paper hover:border-obsidian" aria-label={`Remove goal for ${team.name}`}>
              <Minus className="size-4" />
            </button>
          </form>
          <span className="tabular w-8 text-center font-display text-3xl">{score ?? 0}</span>
          <form action={bumpScore}>
            <input type="hidden" name="matchId" value={match.id} />
            <input type="hidden" name="side" value={side} />
            <input type="hidden" name="delta" value="1" />
            <button className="grid size-10 place-items-center rounded-full bg-obsidian text-paper hover:bg-obsidian/75" aria-label={`Add goal for ${team.name}`}>
              <Plus className="size-4" />
            </button>
          </form>
        </div>
      ))}
      <div className="mt-4 flex flex-wrap gap-2">
        {match.status !== "live" && (
          <form action={setMatchStatus}>
            <input type="hidden" name="matchId" value={match.id} />
            <input type="hidden" name="status" value="live" />
            <button className="btn-ghost btn-sm">{match.status === "finished" ? "Reopen as live" : "Start match"}</button>
          </form>
        )}
        {match.status !== "finished" && (
          <form action={setMatchStatus}>
            <input type="hidden" name="matchId" value={match.id} />
            <input type="hidden" name="status" value="finished" />
            <button className="btn-primary btn-sm">Full time</button>
          </form>
        )}
        <Link href={`/manage/match/${match.id}`} className="btn-ghost btn-sm">
          Goals, cards &amp; details
        </Link>
      </div>
    </div>
  );
}
