import Link from "next/link";
import { Suspense } from "react";
import { loadView, leagueHref, type SP } from "@/lib/league";
import { divisionTables, splitMatches, teamMap, topScorers } from "@/lib/stats";
import { MatchCard } from "@/components/MatchCard";
import { StandingsTable } from "@/components/StandingsTable";
import { SectionTitle, EmptyState } from "@/components/SectionTitle";
import { TeamCrest } from "@/components/TeamCrest";
import { PageSkeleton } from "@/components/Skeleton";
import { ViewHeader } from "@/components/ViewHeader";
import { fmtDay } from "@/lib/format";

export default function LeagueOverview({ params, searchParams }: PageProps<"/[league]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Overview({ params, searchParams }: { params: Promise<{ league: string }>; searchParams: Promise<SP> }) {
  const v = await loadView(params, searchParams);
  const { league, scoped, competition } = v;
  const tz = league.timezone;
  const slug = league.slug;
  const tm = teamMap(scoped);
  const { live, results, upcoming } = splitMatches(scoped.matches);
  const nextRound = upcoming[0]?.round;
  const nextMatches = upcoming.filter((m) => m.round === nextRound).slice(0, 6);
  const lastRound = results[0]?.round;
  const lastResults = results.filter((m) => m.round === lastRound).slice(0, 6);
  const tables = competition ? divisionTables(scoped, v.compDivisions, competition) : [];
  const scorers = topScorers(scoped).slice(0, 5);
  const card = (m: (typeof scoped.matches)[number]) => (
    <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} leagueSlug={slug} />
  );

  return (
    <>
      <ViewHeader view={v} path="" />
      <div className="grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
        <div className="space-y-12">
          {live.length > 0 && (
            <section className="animate-rise">
              <SectionTitle>
                <span className="inline-flex items-center gap-2.5">
                  <span className="size-2 rounded-full bg-live animate-pulse-live" /> Live now
                </span>
              </SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">{live.map(card)}</div>
            </section>
          )}
          {(nextMatches.length > 0 || (v.isCurrent && live.length === 0 && lastResults.length === 0)) && (
            <section className="animate-rise">
              <SectionTitle href={leagueHref(slug, "matches", v.query)}>{nextRound ? `Up next · Matchday ${nextRound}` : "Up next"}</SectionTitle>
              {nextMatches.length ? (
                <div className="grid gap-3 sm:grid-cols-2">{nextMatches.map(card)}</div>
              ) : (
                <EmptyState title="No upcoming matches">The schedule will appear here once it&apos;s published.</EmptyState>
              )}
            </section>
          )}
          {lastResults.length > 0 && (
            <section className="animate-rise">
              <SectionTitle href={leagueHref(slug, "matches", v.query)}>{`${v.isCurrent ? "Latest results" : "Final matchday"} · Matchday ${lastRound}`}</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">{lastResults.map(card)}</div>
            </section>
          )}
          {v.isCurrent && v.news.length > 0 && (
            <section>
              <SectionTitle>News</SectionTitle>
              <div className="divide-y divide-concrete border-y border-concrete">
                {v.news.slice(0, 3).map((n) => (
                  <article key={n.id} className="py-5">
                    <p className="text-sm text-steel">
                      {fmtDay(n.createdAt, tz)}
                      {n.pinned && " · Pinned"}
                    </p>
                    <h3 className="mt-1 text-xl font-medium">{n.title}</h3>
                    <p className="mt-2 max-w-2xl leading-relaxed text-steel">{n.body}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-12">
          {tables.map((t) => (
            <section key={t.division?.id ?? "all"}>
              <SectionTitle href={leagueHref(slug, "table", v.query)} linkLabel="Full table">
                {tables.length > 1 && t.division ? t.division.name : "Table"}
              </SectionTitle>
              <StandingsTable rows={t.rows} leagueSlug={slug} seasonQuery={v.query.season} compact promotion={competition?.playoffSpots ?? 0} />
            </section>
          ))}
          <section>
            <SectionTitle href={leagueHref(slug, "stats", v.query)}>Top scorers</SectionTitle>
            {scorers.length ? (
              <ol className="border-t border-obsidian">
                {scorers.map((s, i) => (
                  <li key={s.player.id} className="flex items-center gap-4 border-b border-concrete py-3.5">
                    <span className="w-4 text-steel tabular">{i + 1}</span>
                    <TeamCrest team={s.team} size={26} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{s.player.name}</p>
                      <Link href={leagueHref(slug, `teams/${s.team.slug}`, { season: v.query.season })} className="truncate text-sm text-steel hover:text-obsidian">
                        {s.team.name}
                      </Link>
                    </div>
                    <span className="tabular font-display text-3xl font-medium">{s.goals}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState title="No goals yet" />
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
