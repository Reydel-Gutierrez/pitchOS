import Link from "next/link";
import type { Match, Team } from "@/db/schema";
import { fmtDate, fmtTime } from "@/lib/format";
import { LeagueMark } from "./LeagueMark";
import { TeamCrest } from "./TeamCrest";

type MarkLeague = Parameters<typeof LeagueMark>[0]["league"];
export type Tick = { match: Match; home: Team; away: Team; leagueSlug: string; league?: MarkLeague };

/**
 * A slow, endless strip of scores: live first, then results, then what's next.
 * Pauses on hover; stands still for people who prefer reduced motion.
 * Pass `league` on a tick to show that league's mark (the cross-league front page).
 */
export function ScoreTicker({ ticks, tz, label = "Live scores and latest results" }: { ticks: Tick[]; tz?: string; label?: string }) {
  if (!ticks.length) return null;
  // Repeat short lists so one copy is always wider than the screen, then double it for a seamless loop.
  const base: Tick[] = [];
  while (base.length < 14) base.push(...ticks);
  return (
    <section className="overflow-hidden border-b border-concrete bg-paper" aria-label={label}>
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]" style={{ animationDuration: `${Math.max(30, base.length * 4)}s` }}>
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0" aria-hidden={copy === 1 || undefined}>
            {base.map(({ match, home, away, league, leagueSlug }, i) => {
              const hidden = copy === 1 || i >= ticks.length;
              const scored = match.status === "live" || match.status === "finished";
              return (
                <li key={`${match.id}-${copy}-${i}`} aria-hidden={hidden || undefined}>
                  <Link href={`/${leagueSlug}/m/${match.id}`} className="flex items-center gap-3 border-r border-concrete px-6 py-4 hover:bg-mist" tabIndex={hidden ? -1 : undefined}>
                    {league && <LeagueMark league={league} className="size-6" />}
                    {match.status === "live" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-live">
                        <span className="size-1.5 rounded-full bg-live animate-pulse-live" /> LIVE
                      </span>
                    ) : match.status === "finished" ? (
                      <span className="text-xs font-medium text-steel">FT</span>
                    ) : (
                      <span className="whitespace-nowrap text-xs font-medium text-steel">{tz && match.kickoff ? fmtDate(match.kickoff, tz, { weekday: "short", month: "short", day: "numeric" }) : "Next"}</span>
                    )}
                    <TeamCrest team={home} size={20} />
                    <span className="text-sm font-medium">{home.shortName ?? home.name}</span>
                    {scored ? (
                      <span className="font-display text-lg tabular">
                        {match.homeScore}–{match.awayScore}
                      </span>
                    ) : (
                      <span className="bg-mist px-2 py-0.5 text-sm tabular text-steel">{tz && match.kickoff ? fmtTime(match.kickoff, tz) : "vs"}</span>
                    )}
                    <span className="text-sm font-medium">{away.shortName ?? away.name}</span>
                    <TeamCrest team={away} size={20} />
                  </Link>
                </li>
              );
            })}
          </ul>
        ))}
      </div>
    </section>
  );
}
