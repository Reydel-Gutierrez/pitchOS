import Link from "next/link";
import { Clock, Play } from "lucide-react";
import type { Match, Team } from "@/db/schema";
import { fmtDay, fmtTime } from "@/lib/format";
import { TeamCrest } from "./TeamCrest";
import { StatusPill } from "./StatusPill";

/** The one match that matters right now, big: live, else next up, else the latest result. */
export function MatchSpotlight({ match, home, away, tz, leagueSlug, label, accent, watch = false }: { match: Match; home: Team; away: Team; tz: string; leagueSlug: string; label: string; accent: string; watch?: boolean }) {
  const scored = match.status === "live" || match.status === "finished";
  const side = (t: Team, align: "left" | "right") => (
    <div className={align === "left" ? "flex flex-col items-center gap-3 text-center" : "flex flex-col items-center gap-3 text-center"}>
      <TeamCrest team={t} size={84} className="size-14 drop-shadow-[0_6px_18px_rgba(0,0,0,0.5)] sm:size-[84px]" />
      <span className="max-w-[9rem] text-sm font-medium leading-tight sm:text-base md:text-lg">{t.name}</span>
    </div>
  );
  return (
    <div className="group relative block overflow-hidden bg-obsidian p-6 text-paper md:p-8">
      <Link href={`/${leagueSlug}/m/${match.id}`} className="absolute inset-0 z-10" aria-label={`${home.name} v ${away.name}, match details`} />
      <div
        className="pointer-events-none absolute inset-0 opacity-50 transition duration-500 group-hover:opacity-70"
        style={{ background: `radial-gradient(ellipse 45% 80% at 0% 50%, ${home.color}88, transparent 70%), radial-gradient(ellipse 45% 80% at 100% 50%, ${away.color}88, transparent 70%)` }}
      />
      <div className="absolute inset-x-0 top-0 h-1" style={{ background: accent }} />
      <div className="relative">
        <div className="flex items-center justify-between gap-3 text-sm text-paper/70">
          <span className="font-medium uppercase tracking-[0.14em]">{label}</span>
          <StatusPill status={match.status} className={match.status === "finished" ? "!bg-paper !text-obsidian" : undefined} />
        </div>
        <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          {side(home, "left")}
          <div className="text-center">
            {scored ? (
              <span className="whitespace-nowrap font-display text-5xl tabular sm:text-6xl md:text-7xl">
                {match.homeScore}
                <span className="px-1.5 text-paper/40 sm:px-2">–</span>
                {match.awayScore}
              </span>
            ) : (
              <>
                <span className="block whitespace-nowrap font-display text-4xl tabular sm:text-5xl md:text-6xl">{fmtTime(match.kickoff, tz)}</span>
                <span className="mt-1 block text-sm text-paper/70">{fmtDay(match.kickoff, tz)}</span>
              </>
            )}
          </div>
          {side(away, "right")}
        </div>
        {watch && match.status !== "finished" && (
          <div className="relative z-20 mt-8 flex justify-center">
            {match.videoUrl ? (
              <a href={match.videoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-paper px-5 py-2.5 text-sm font-medium text-obsidian transition hover:bg-paper/90">
                <Play className="size-4 fill-current" /> {match.status === "live" ? "Watch live on YouTube" : "Stream link ready"}
              </a>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-paper/25 px-5 py-2.5 text-sm text-paper/70">
                <Clock className="size-4" /> {match.status === "live" ? "Stream link not ready yet" : "Stream link not ready yet · posted before kick-off"}
              </span>
            )}
          </div>
        )}
        <p className="mt-8 text-center text-sm text-paper/60">
          Matchday {match.round}
          {match.venue ? ` · ${match.venue}` : ""}
          {scored ? ` · ${fmtDay(match.kickoff, tz)}` : ""}
        </p>
      </div>
    </div>
  );
}
