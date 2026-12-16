import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { loadView, leagueHref, type SP } from "@/lib/league";
import { divisionTables, teamRow } from "@/lib/stats";
import { TeamCrest } from "@/components/TeamCrest";
import { FormBadges } from "@/components/FormBadges";
import { PageSkeleton } from "@/components/Skeleton";
import { EmptyState } from "@/components/SectionTitle";
import { ViewHeader } from "@/components/ViewHeader";

export const metadata: Metadata = { title: "Teams" };

export default function TeamsPage({ params, searchParams }: PageProps<"/[league]/teams">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Teams params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Teams({ params, searchParams }: { params: Promise<{ league: string }>; searchParams: Promise<SP> }) {
  const v = await loadView(params, searchParams);
  const tables = v.competition ? divisionTables(v.scoped, v.compDivisions, v.competition) : [];
  const teams = v.data.teams.filter((t) => v.data.entries.some((e) => e.teamId === t.id));
  return (
    <div>
      <ViewHeader view={v} path="teams" />
      <h2 className="mb-6 text-2xl font-medium tracking-tight">Teams · {v.season.name}</h2>
      {!teams.length && <EmptyState title="No teams yet" />}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {[...teams]
          .sort((a, b) => (teamRow(tables, a.id)?.row.position ?? 99) - (teamRow(tables, b.id)?.row.position ?? 99))
          .map((t) => {
            const r = teamRow(tables, t.id);
            return (
              <Link
                key={t.id}
                href={leagueHref(v.league.slug, `teams/${t.slug}`, { season: v.query.season })}
                className="group flex flex-col overflow-hidden border border-concrete bg-paper transition duration-300 hover:border-obsidian"
              >
                <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-mist">
                  <div className="absolute inset-0 opacity-30 transition duration-500 group-hover:opacity-50" style={{ background: `radial-gradient(circle at 50% 55%, ${t.color}, transparent 62%)` }} />
                  <div className="absolute inset-x-0 bottom-0 flex h-1">
                    <span className="flex-1" style={{ background: t.color }} />
                    <span className="flex-1" style={{ background: t.color2 }} />
                  </div>
                  {r && <span className="absolute left-3 top-3 font-display text-2xl tabular text-obsidian/70">{r.row.position}</span>}
                  <TeamCrest team={t} size={112} className="relative size-20 drop-shadow-[0_12px_22px_rgba(0,0,0,0.22)] transition duration-500 group-hover:-translate-y-1 group-hover:scale-105 md:size-28" />
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="font-medium leading-tight">{t.name}</p>
                  {r ? (
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="text-sm text-steel">
                        <b className="font-display text-lg font-medium text-obsidian tabular">{r.row.points}</b> pts
                      </span>
                      <span className="hidden sm:block">
                        <FormBadges form={r.row.form.slice(-5)} />
                      </span>
                    </div>
                  ) : (
                    <p className="mt-3 text-sm text-steel">No games yet</p>
                  )}
                </div>
              </Link>
            );
          })}
      </div>
    </div>
  );
}
