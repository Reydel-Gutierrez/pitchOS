import type { Metadata } from "next";
import { Suspense } from "react";
import { loadView, type SP } from "@/lib/league";
import { ViewHeader } from "@/components/ViewHeader";
import { discipline, divisionTables, topScorers } from "@/lib/stats";
import { TeamCrest } from "@/components/TeamCrest";
import { SectionTitle, EmptyState } from "@/components/SectionTitle";
import { PageSkeleton } from "@/components/Skeleton";
import type { Team } from "@/db/schema";

export const metadata: Metadata = { title: "Stats" };

export default function StatsPage({ params, searchParams }: PageProps<"/[league]/stats">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Stats params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Stats({ params, searchParams }: { params: Promise<{ league: string }>; searchParams: Promise<SP> }) {
  const v = await loadView(params, searchParams);
  const b = v.scoped;
  const scorers = topScorers(b).slice(0, 20);
  const cards = discipline(b).slice(0, 10);
  const table = v.competition ? divisionTables(b, v.compDivisions, v.competition).flatMap((t) => t.rows) : [];
  const finished = b.matches.filter((m) => m.status === "finished");
  const totalGoals = finished.reduce((s, m) => s + (m.homeScore ?? 0) + (m.awayScore ?? 0), 0);
  const bestAttack = [...table].sort((a, b) => b.goalsFor - a.goalsFor)[0];
  const bestDefense = [...table].filter((r) => r.played).sort((a, b) => a.goalsAgainst - b.goalsAgainst)[0];
  const max = scorers[0]?.goals ?? 1;

  return (
    <div className="space-y-14">
      <ViewHeader view={v} path="stats" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Goals scored" value={totalGoals} />
        <Stat label="Goals per match" value={finished.length ? (totalGoals / finished.length).toFixed(2) : "–"} />
        <Stat label="Best attack" value={bestAttack?.goalsFor ?? "–"} team={bestAttack?.team} />
        <Stat label="Best defense" value={bestDefense?.goalsAgainst ?? "–"} team={bestDefense?.team} />
      </div>

      <div className="grid gap-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <section>
          <SectionTitle>Top scorers</SectionTitle>
          {scorers.length ? (
            <ol className="border-t border-obsidian">
              {scorers.map((s, i) => (
                <li key={s.player.id} className="flex items-center gap-4 border-b border-concrete py-3.5">
                  <span className="w-5 text-steel tabular">{i + 1}</span>
                  <TeamCrest team={s.team} size={28} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.player.name}</p>
                    <div className="mt-2 h-1 bg-mist">
                      <div className="h-full bg-obsidian" style={{ width: `${(s.goals / max) * 100}%` }} />
                    </div>
                  </div>
                  <div className="w-12 text-right">
                    <span className="tabular font-display text-3xl font-medium">{s.goals}</span>
                    {s.penalties > 0 && <p className="text-xs text-steel">{s.penalties} pen</p>}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="No goals yet" />
          )}
        </section>
        <section>
          <SectionTitle>Discipline</SectionTitle>
          {cards.length ? (
            <ul className="border-t border-obsidian">
              {cards.map((c) => (
                <li key={c.player.id} className="flex items-center gap-4 border-b border-concrete py-3.5">
                  <TeamCrest team={c.team} size={24} />
                  <span className="min-w-0 flex-1 truncate">{c.player.name}</span>
                  <span className="flex items-center gap-4 text-sm tabular">
                    <span className="inline-flex items-center gap-1.5"><span className="h-4 w-3 rounded-[2px] bg-[#f5c400]" />{c.yellow}</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-4 w-3 rounded-[2px] bg-live" />{c.red}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Clean so far" />
          )}
        </section>
      </div>
    </div>
  );
}

function Stat({ label, value, team }: { label: string; value: React.ReactNode; team?: Team }) {
  return (
    <div className="bg-mist p-5">
      <p className="text-sm text-steel">{label}</p>
      <div className="mt-3 flex items-center gap-3">
        {team && <TeamCrest team={team} size={28} />}
        <span className="tabular font-display text-4xl font-medium md:text-5xl">{value}</span>
      </div>
      {team && <p className="mt-2 truncate text-sm font-medium">{team.name}</p>}
    </div>
  );
}
