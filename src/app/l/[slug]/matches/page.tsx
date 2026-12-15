import type { Metadata } from "next";
import { Suspense } from "react";
import { clsx } from "clsx";
import { loadLeague } from "@/lib/league";
import { teamMap } from "@/lib/stats";
import { MatchCard } from "@/components/MatchCard";
import { EmptyState } from "@/components/SectionTitle";
import { PageSkeleton } from "@/components/Skeleton";
import { ScrollToCurrent } from "@/components/ScrollToCurrent";
import { fmtLongDay } from "@/lib/format";
import type { Match } from "@/db/schema";

export const metadata: Metadata = { title: "Matches" };

export default function MatchesPage({ params }: PageProps<"/l/[slug]/matches">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Matches params={params} />
    </Suspense>
  );
}

async function Matches({ params }: { params: Promise<{ slug: string }> }) {
  const b = await loadLeague(params);
  const tz = b.league.timezone;
  const tm = teamMap(b);
  if (!b.matches.length) return <EmptyState title="No matches scheduled yet">Check back soon.</EmptyState>;

  const rounds = new Map<number, Match[]>();
  for (const m of b.matches) rounds.set(m.round, [...(rounds.get(m.round) ?? []), m]);
  const roundNums = [...rounds.keys()].sort((a, b) => a - b);
  const current =
    roundNums.find((r) => rounds.get(r)!.some((m) => m.status !== "finished")) ?? roundNums[roundNums.length - 1];

  return (
    <div>
      <ScrollToCurrent id={String(current)} />
      <div className="sticky top-0 z-30 -mx-5 mb-8 bg-paper/95 px-5 py-3 backdrop-blur md:top-[57px] md:-mx-12 md:px-12">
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
          return (
            <section key={r} id={`md-${r}`} className="scroll-mt-36">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 className="text-2xl font-medium tracking-tight">Matchday {r}</h2>
                <span className="text-steel">{first ? fmtLongDay(first, tz) : "Date TBD"}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ms.map((m) => (
                  <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
