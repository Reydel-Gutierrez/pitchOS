import type { Metadata } from "next";
import { Suspense } from "react";
import { loadLeague } from "@/lib/league";
import { computeStandings } from "@/lib/standings";
import { StandingsTable } from "@/components/StandingsTable";
import { PageSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Table" };

export default function TablePage({ params }: PageProps<"/l/[slug]/table">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Table params={params} />
    </Suspense>
  );
}

async function Table({ params }: { params: Promise<{ slug: string }> }) {
  const b = await loadLeague(params);
  const rows = computeStandings(b.teams, b.matches, b.league);
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-medium tracking-tight">Standings</h2>
      <StandingsTable rows={rows} leagueSlug={b.league.slug} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-steel">
        <span>The heavy line marks the playoff places.</span>
        <span>
          Win {b.league.pointsWin} pts · Draw {b.league.pointsDraw} pt · Ties broken by goal difference, then goals scored
        </span>
      </div>
    </div>
  );
}
