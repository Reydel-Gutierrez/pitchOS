import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { clsx } from "clsx";
import { leagueHref, loadView, type SP } from "@/lib/league";
import { ViewHeader } from "@/components/ViewHeader";
import { divisionTables, leaders, LEADER_STATS, playerLines, type LeaderStat } from "@/lib/stats";
import { TeamCrest } from "@/components/TeamCrest";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { LeaderCard } from "@/components/LeaderCard";
import { EmptyState } from "@/components/SectionTitle";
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
  const [v, sp] = await Promise.all([loadView(params, searchParams), searchParams]);
  const b = v.scoped;
  const slug = v.league.slug;
  const lines = playerLines(b);
  const statParam = typeof sp.stat === "string" && sp.stat in LEADER_STATS ? (sp.stat as LeaderStat) : null;
  const teamHref = (t: string) => leagueHref(slug, `teams/${t}`, { season: v.query.season });
  const statHref = (stat?: LeaderStat) => leagueHref(slug, "stats", { ...v.query, stat });

  if (statParam) {
    const rows = leaders(lines, statParam);
    const cards = statParam === "yellow" || statParam === "red";
    return (
      <div className="space-y-8">
        <ViewHeader view={v} path="stats" />
        <Link href={statHref()} className="inline-flex items-center gap-2 text-sm text-steel hover:text-obsidian">
          <ArrowLeft className="size-4" /> All stats
        </Link>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
          {(Object.keys(LEADER_STATS) as LeaderStat[]).map((k) => (
            <Link key={k} href={statHref(k)} className={clsx("chip", k === statParam && "chip-active")}>
              {LEADER_STATS[k].label}
            </Link>
          ))}
        </div>
        {rows.length ? (
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-obsidian text-sm text-steel">
                <th className="w-10 py-3 font-normal">#</th>
                <th className="py-3 font-normal">Player</th>
                <th className="hidden py-3 font-normal md:table-cell">Team</th>
                <th className="hidden w-16 py-3 text-right font-normal sm:table-cell">MP</th>
                {cards ? (
                  <>
                    <th className="w-14 py-3 text-right font-normal">Y</th>
                    <th className="w-14 py-3 text-right font-normal">R</th>
                  </>
                ) : (
                  <>
                    <th className="hidden w-14 py-3 text-right font-normal sm:table-cell">G</th>
                    <th className="hidden w-14 py-3 text-right font-normal sm:table-cell">A</th>
                  </>
                )}
                <th className="w-20 py-3 text-right font-medium text-obsidian">{LEADER_STATS[statParam].short}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.player.id} className="border-b border-concrete">
                  <td className="py-3 text-steel tabular">{r.rank}</td>
                  <td className="py-3">
                    <span className="flex items-center gap-3">
                      <PlayerPhoto player={r.player} team={r.team} size={40} />
                      <span className="min-w-0">
                        <span className="block font-medium leading-tight">{r.player.name}</span>
                        <Link href={teamHref(r.team.slug)} className="block text-sm leading-tight text-steel hover:text-obsidian md:hidden">
                          {r.team.name}
                        </Link>
                      </span>
                    </span>
                  </td>
                  <td className="hidden py-3 md:table-cell">
                    <Link href={teamHref(r.team.slug)} className="flex items-center gap-2 hover:underline">
                      <TeamCrest team={r.team} size={20} /> {r.team.name}
                    </Link>
                  </td>
                  <td className="hidden py-3 text-right text-steel tabular sm:table-cell">{r.apps}</td>
                  {cards ? (
                    <>
                      <td className="py-3 text-right tabular">{r.yellow}</td>
                      <td className="py-3 text-right tabular">{r.red}</td>
                    </>
                  ) : (
                    <>
                      <td className="hidden py-3 text-right tabular sm:table-cell">{r.goals}</td>
                      <td className="hidden py-3 text-right tabular sm:table-cell">{r.assists}</td>
                    </>
                  )}
                  <td className="py-3 text-right font-display text-2xl tabular">{r.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <EmptyState title="Nothing recorded yet" />
        )}
      </div>
    );
  }

  const table = v.competition ? divisionTables(b, v.compDivisions, v.competition).flatMap((t) => t.rows) : [];
  const finished = b.matches.filter((m) => m.status === "finished");
  const totalGoals = finished.reduce((s, m) => s + (m.homeScore ?? 0) + (m.awayScore ?? 0), 0);
  const bestAttack = [...table].sort((a, b) => b.goalsFor - a.goalsFor)[0];
  const bestDefense = [...table].filter((r) => r.played).sort((a, b) => a.goalsAgainst - b.goalsAgainst)[0];

  return (
    <div className="space-y-12">
      <ViewHeader view={v} path="stats" />
      <section>
        <h2 className="mb-5 text-2xl font-medium tracking-tight">Player leaders</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(["goals", "assists", "contributions"] as const).map((k) => (
            <LeaderCard key={k} title={LEADER_STATS[k].label} rows={leaders(lines, k)} href={statHref(k)} teamHref={teamHref} />
          ))}
        </div>
      </section>
      <section>
        <h2 className="mb-5 text-2xl font-medium tracking-tight">Team stats</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="Goals scored" value={totalGoals} />
          <Stat label="Goals per match" value={finished.length ? (totalGoals / finished.length).toFixed(2) : "–"} />
          <Stat label="Best attack" value={bestAttack?.goalsFor ?? "–"} team={bestAttack?.team} />
          <Stat label="Best defense" value={bestDefense?.goalsAgainst ?? "–"} team={bestDefense?.team} />
        </div>
      </section>
      <section>
        <h2 className="mb-5 text-2xl font-medium tracking-tight">Discipline</h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {(["yellow", "red"] as const).map((k) => (
            <LeaderCard key={k} title={LEADER_STATS[k].label} rows={leaders(lines, k)} href={statHref(k)} teamHref={teamHref} />
          ))}
        </div>
      </section>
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
      {team && <p className="mt-2 text-sm font-medium leading-tight">{team.name}</p>}
    </div>
  );
}
