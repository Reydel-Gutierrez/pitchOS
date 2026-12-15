import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { loadView, leagueHref, type SP } from "@/lib/league";
import { divisionTables, teamRow } from "@/lib/stats";
import { TeamCrest } from "@/components/TeamCrest";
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

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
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
        {teams.map((t) => {
          const r = teamRow(tables, t.id);
          return (
            <Link key={t.id} href={leagueHref(v.league.slug, `teams/${t.slug}`, { season: v.query.season })} className="group block">
              <div className="relative grid aspect-square place-items-center overflow-hidden" style={{ background: t.color }}>
                <div className="absolute -bottom-1/4 -right-1/4 size-3/4 rotate-12 opacity-25 transition duration-500 group-hover:scale-110" style={{ background: t.color2 }} />
                <div className="relative grid size-28 place-items-center bg-paper/0 transition duration-500 group-hover:scale-105">
                  <TeamCrest team={t} size={96} />
                </div>
              </div>
              <div className="pt-3">
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-steel">
                  {r ? `${tables.length > 1 && r.division ? `${r.division.name} · ` : ""}${ordinal(r.row.position)} · ${r.row.points} pts` : "No games yet"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
