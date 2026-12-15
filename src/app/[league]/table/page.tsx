import type { Metadata } from "next";
import { Suspense } from "react";
import { loadView, type SP } from "@/lib/league";
import { divisionTables } from "@/lib/stats";
import { StandingsTable } from "@/components/StandingsTable";
import { PageSkeleton } from "@/components/Skeleton";
import { ViewHeader } from "@/components/ViewHeader";
import { EmptyState } from "@/components/SectionTitle";

export const metadata: Metadata = { title: "Table" };

export default function TablePage({ params, searchParams }: PageProps<"/[league]/table">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Table params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Table({ params, searchParams }: { params: Promise<{ league: string }>; searchParams: Promise<SP> }) {
  const v = await loadView(params, searchParams);
  const c = v.competition;
  if (!c) return <EmptyState title="No competition yet" />;
  const tables = divisionTables(v.scoped, v.compDivisions, c);
  return (
    <div className="space-y-12">
      <ViewHeader view={v} path="table" />
      {tables.map((t) => (
        <section key={t.division?.id ?? "all"} className="space-y-6">
          <h2 className="text-2xl font-medium tracking-tight">{tables.length > 1 && t.division ? t.division.name : "Standings"}</h2>
          {t.rows.length ? (
            <StandingsTable rows={t.rows} leagueSlug={v.league.slug} seasonQuery={v.query.season} promotion={c.playoffSpots} />
          ) : (
            <EmptyState title="No teams in this division yet" />
          )}
        </section>
      ))}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-steel">
        {c.playoffSpots > 0 && <span>The heavy line marks the top {c.playoffSpots} places.</span>}
        <span>
          Win {c.pointsWin} pts · Draw {c.pointsDraw} pt · Ties broken by goal difference, then goals scored
        </span>
      </div>
    </div>
  );
}
