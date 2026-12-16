import type { Metadata } from "next";
import { Suspense } from "react";
import { loadView, type SP } from "@/lib/league";
import { teamMap } from "@/lib/stats";
import { FixtureRow } from "@/components/FixtureRow";
import { EmptyState } from "@/components/SectionTitle";
import { PageSkeleton } from "@/components/Skeleton";
import { ScrollToCurrent } from "@/components/ScrollToCurrent";
import { ViewHeader } from "@/components/ViewHeader";
import { fmtLongDay } from "@/lib/format";
import { clsx } from "clsx";
import type { Match } from "@/db/schema";

export const metadata: Metadata = { title: "Matches" };

export default function MatchesPage({ params, searchParams }: PageProps<"/[league]/matches">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Matches params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Matches({ params, searchParams }: { params: Promise<{ league: string }>; searchParams: Promise<SP> }) {
  const v = await loadView(params, searchParams);
  const tz = v.league.timezone;
  const tm = teamMap(v.scoped);
  const showDiv = v.compDivisions.length > 1;
  if (!v.scoped.matches.length)
    return (
      <>
        <ViewHeader view={v} path="matches" />
        <EmptyState title="No matches scheduled yet">Check back soon.</EmptyState>
      </>
    );

  const rounds = new Map<number, Match[]>();
  for (const m of v.scoped.matches) rounds.set(m.round, [...(rounds.get(m.round) ?? []), m]);
  const roundNums = [...rounds.keys()].sort((a, b) => a - b);
  const current = roundNums.find((r) => rounds.get(r)!.some((m) => m.status !== "finished")) ?? roundNums[roundNums.length - 1];

  return (
    <div>
      <ViewHeader view={v} path="matches" />
      <ScrollToCurrent id={String(current)} />
      <div className="sticky top-16 z-30 -mx-5 mb-8 border-b border-concrete bg-paper/95 px-5 py-3 backdrop-blur md:-mx-12 md:px-12">
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {roundNums.map((r) => (
            <a key={r} id={`chip-${r}`} href={`#md-${r}`} className={clsx("chip", r === current && "chip-active")}>
              Matchday {r}
            </a>
          ))}
        </div>
      </div>
      <div className="space-y-12">
        {roundNums.map((r) => {
          const ms = rounds.get(r)!.sort((a, b) => (a.kickoff?.getTime() ?? 0) - (b.kickoff?.getTime() ?? 0));
          const first = ms.find((m) => m.kickoff)?.kickoff;
          const groups = showDiv
            ? v.compDivisions.map((d) => ({ name: d.name, ms: ms.filter((m) => m.divisionId === d.id) })).filter((g) => g.ms.length)
            : [{ name: "", ms }];
          return (
            <section key={r} id={`md-${r}`} className="scroll-mt-40">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-2xl font-medium tracking-tight">Matchday {r}</h2>
                <span className="text-steel">{first ? fmtLongDay(first, tz) : "Date TBD"}</span>
              </div>
              <div className="space-y-6">
                {groups.map((g) => (
                  <div key={g.name}>
                    {g.name && <p className="mb-2 text-sm text-steel">{g.name}</p>}
                    <div className="divide-y divide-concrete border-y border-obsidian">
                      {g.ms.map((m) => (
                        <FixtureRow key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} leagueSlug={v.league.slug} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
