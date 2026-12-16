import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { LeagueCard } from "@/lib/data";
import { fmtDay } from "@/lib/format";
import { LeagueMark } from "./LeagueMark";

/** A league in the gallery: the crest is the hero, lit by the league's own color on a soft white stage. */
export function LeagueTile({ league }: { league: LeagueCard }) {
  return (
    <Link href={`/${league.slug}`} className="group relative flex flex-col overflow-hidden border border-concrete bg-paper transition duration-300 hover:border-obsidian">
      <div className="relative grid aspect-[5/4] place-items-center overflow-hidden bg-mist">
        <div
          className="absolute inset-0 opacity-25 transition duration-500 group-hover:opacity-40"
          style={{ background: `radial-gradient(circle at 50% 55%, ${league.color}, transparent 62%)` }}
        />
        <div className="absolute inset-x-0 bottom-0 h-1" style={{ background: league.color }} />
        {league.liveCount > 0 && (
          <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-live px-2.5 py-0.5 text-xs font-medium text-paper">
            <span className="size-1.5 rounded-full bg-paper animate-pulse-live" /> {league.liveCount} live
          </span>
        )}
        {league.featured && <span className="absolute right-4 top-4 rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium">Featured</span>}
        <LeagueMark league={league} className="relative size-36 drop-shadow-[0_14px_28px_rgba(0,0,0,0.22)] transition duration-500 group-hover:-translate-y-1 group-hover:scale-105 md:size-40" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className="display text-2xl leading-tight">{league.name}</h3>
          <ArrowUpRight className="mt-1 size-5 shrink-0 text-faint transition group-hover:text-obsidian" />
        </div>
        <p className="mt-1 text-sm text-steel">{[league.city, league.seasonName].filter(Boolean).join(" · ")}</p>
        <dl className="mt-5 grid grid-cols-2 border-t border-concrete pt-4 text-sm">
          <div>
            <dt className="text-steel">Teams</dt>
            <dd className="font-display text-xl tabular">{league.teamCount}</dd>
          </div>
          <div>
            <dt className="text-steel">{league.liveCount ? "Status" : "Next match"}</dt>
            <dd className="font-medium">{league.liveCount ? <span className="text-live">Playing now</span> : league.nextKickoff ? fmtDay(league.nextKickoff, league.timezone) : "TBD"}</dd>
          </div>
        </dl>
      </div>
    </Link>
  );
}
