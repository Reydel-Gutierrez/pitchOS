import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { loadView, type SP } from "@/lib/league";
import { divisionTables } from "@/lib/stats";
import { computeStandings, type StandingRow } from "@/lib/standings";
import { StandingsTable } from "@/components/StandingsTable";
import { PageSkeleton } from "@/components/Skeleton";
import { ViewHeader } from "@/components/ViewHeader";
import { EmptyState } from "@/components/SectionTitle";
import { TeamCrest } from "@/components/TeamCrest";
import { FormBadges } from "@/components/FormBadges";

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
  if (!c) return <EmptyState title="No table yet" />;
  // A league has one table. Older data with several divisions still renders, one after another.
  const tables = divisionTables(v.scoped, v.compDivisions, c);
  const href = (r: StandingRow) => `/${v.league.slug}/teams/${r.team.slug}${v.query.season ? `?season=${v.query.season}` : ""}`;

  return (
    <div className="space-y-12">
      <ViewHeader view={v} path="table" />
      {tables.map((t) => {
        const matches = v.scoped.matches.filter((m) => !t.division || m.divisionId === t.division.id);
        const done = matches.filter((m) => m.status === "finished");
        const lastRound = Math.max(0, ...done.map((m) => m.round ?? 0));
        const teams = t.rows.map((r) => r.team);
        const prev = lastRound > 1 ? computeStandings(teams, done.filter((m) => (m.round ?? 0) < lastRound), c) : null;
        const movement = prev ? new Map(t.rows.map((r) => [r.team.id, prev.find((p) => p.team.id === r.team.id)!.position - r.position])) : undefined;
        const [first, second, third] = t.rows;
        const played = first && first.played > 0;
        return (
          <section key={t.division?.id ?? "all"} className="space-y-8">
            {tables.length > 1 && t.division && <h2 className="text-2xl font-medium tracking-tight">{t.division.name}</h2>}
            {played && (
              <div className="grid grid-cols-2 gap-px bg-concrete sm:grid-cols-[1.4fr_1fr_1fr]">
                <Link href={href(first)} className="group relative col-span-2 overflow-hidden bg-obsidian p-6 text-paper sm:col-span-1 md:p-8">
                  <div className="pointer-events-none absolute inset-0 opacity-60 transition duration-500 group-hover:opacity-80" style={{ background: `radial-gradient(ellipse 70% 90% at 100% 0%, ${first.team.color}aa, transparent 70%)` }} />
                  <TeamCrest team={first.team} size={180} className="pointer-events-none absolute -bottom-8 -right-6 size-44 opacity-15 grayscale md:size-56" />
                  <div className="relative">
                    <p className="text-sm font-medium uppercase tracking-[0.14em] text-paper/70">Top of the table</p>
                    <div className="mt-6 flex items-center gap-4">
                      <TeamCrest team={first.team} size={72} className="size-16 drop-shadow-[0_6px_18px_rgba(0,0,0,0.5)] md:size-[72px]" />
                      <div className="min-w-0">
                        <p className="font-display text-2xl font-medium leading-tight md:text-3xl">{first.team.name}</p>
                        <p className="text-sm text-paper/70">
                          {first.won}W {first.drawn}D {first.lost}L · {first.goalDiff > 0 ? "+" : ""}
                          {first.goalDiff} GD
                        </p>
                      </div>
                    </div>
                    <div className="mt-8 flex items-end justify-between gap-4">
                      <p>
                        <span className="font-display text-6xl tabular leading-none">{first.points}</span>
                        <span className="ml-2 text-paper/70">pts</span>
                      </p>
                      <div className="text-right">
                        <FormBadges form={first.form} inverse />
                        {second && <p className="mt-2 text-sm text-paper/70">{first.points === second.points ? "Level on points" : `${first.points - second.points} ${first.points - second.points === 1 ? "pt" : "pts"} clear`}</p>}
                      </div>
                    </div>
                  </div>
                </Link>
                {[second, third].filter(Boolean).map((r) => (
                  <Link key={r.team.id} href={href(r)} className="group relative flex flex-col justify-between overflow-hidden bg-paper p-4 transition sm:p-6 hover:bg-mist">
                    <div className="pointer-events-none absolute inset-0 opacity-30" style={{ background: `radial-gradient(ellipse 80% 70% at 100% 0%, ${r.team.color}55, transparent 70%)` }} />
                    <div className="relative flex items-start justify-between">
                      <span className="font-display text-4xl leading-none text-concrete sm:text-5xl">{r.position}</span>
                      <TeamCrest team={r.team} size={56} className="size-10 sm:size-14" />
                    </div>
                    <div className="relative mt-6 sm:mt-8">
                      <p className="text-lg font-medium leading-tight">{r.team.name}</p>
                      <p className="text-sm text-steel">
                        <span className="font-display text-2xl tabular text-obsidian">{r.points}</span> pts<span className="hidden sm:inline"> · {first.points - r.points} behind</span>
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
            {t.rows.length ? (
              <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
                <StandingsTable rows={t.rows} leagueSlug={v.league.slug} seasonQuery={v.query.season} promotion={c.playoffSpots} movement={movement} />
              </div>
            ) : (
              <EmptyState title="No teams in the table yet" />
            )}
            {lastRound > 0 && <p className="text-sm text-steel">After matchday {lastRound}. Arrows show the change since matchday {Math.max(1, lastRound - 1)}.</p>}
          </section>
        );
      })}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-concrete pt-5 text-sm text-steel">
        {c.playoffSpots > 0 && (
          <span className="inline-flex items-center gap-2">
            <span className="h-3.5 w-[3px] bg-obsidian" /> Top {c.playoffSpots} make the playoffs
          </span>
        )}
        <span>
          Win {c.pointsWin} pts · Draw {c.pointsDraw} pt · Ties broken by goal difference, then goals scored
        </span>
      </div>
    </div>
  );
}
