import Link from "next/link";
import { Suspense } from "react";
import { loadLeague } from "@/lib/league";
import { computeStandings } from "@/lib/standings";
import { splitMatches, teamMap, topScorers } from "@/lib/stats";
import { MatchCard } from "@/components/MatchCard";
import { StandingsTable } from "@/components/StandingsTable";
import { SectionTitle, EmptyState } from "@/components/SectionTitle";
import { TeamCrest } from "@/components/TeamCrest";
import { PageSkeleton } from "@/components/Skeleton";
import { fmtDay } from "@/lib/format";

export default function LeagueOverview({ params }: PageProps<"/l/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Overview params={params} />
    </Suspense>
  );
}

async function Overview({ params }: { params: Promise<{ slug: string }> }) {
  const b = await loadLeague(params);
  const { league } = b;
  const tz = league.timezone;
  const tm = teamMap(b);
  const { live, results, upcoming } = splitMatches(b.matches);
  const nextRound = upcoming[0]?.round;
  const nextMatches = upcoming.filter((m) => m.round === nextRound).slice(0, 6);
  const lastRound = results[0]?.round;
  const lastResults = results.filter((m) => m.round === lastRound).slice(0, 6);
  const table = computeStandings(b.teams, b.matches, league);
  const scorers = topScorers(b).slice(0, 5);
  const base = `/l/${league.slug}`;

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
      <div className="space-y-12">
        {live.length > 0 && (
          <section className="animate-rise">
            <SectionTitle>
              <span className="inline-flex items-center gap-2.5">
                <span className="size-2 rounded-full bg-live animate-pulse-live" /> Live now
              </span>
            </SectionTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              {live.map((m) => (
                <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} />
              ))}
            </div>
          </section>
        )}

        <section className="animate-rise">
          <SectionTitle href={`${base}/matches`}>{nextRound ? `Up next · Matchday ${nextRound}` : "Up next"}</SectionTitle>
          {nextMatches.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {nextMatches.map((m) => (
                <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} />
              ))}
            </div>
          ) : (
            <EmptyState title="No upcoming matches">The schedule will appear here once it&apos;s published.</EmptyState>
          )}
        </section>

        {lastResults.length > 0 && (
          <section className="animate-rise">
            <SectionTitle href={`${base}/matches`}>{`Latest results · Matchday ${lastRound}`}</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-2">
              {lastResults.map((m) => (
                <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} />
              ))}
            </div>
          </section>
        )}

        {b.news.length > 0 && (
          <section>
            <SectionTitle>News</SectionTitle>
            <div className="divide-y divide-concrete border-y border-concrete">
              {b.news.slice(0, 3).map((n) => (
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
        <section>
          <SectionTitle href={`${base}/table`} linkLabel="Full table">
            Table
          </SectionTitle>
          <StandingsTable rows={table} leagueSlug={league.slug} compact />
        </section>
        <section>
          <SectionTitle href={`${base}/stats`}>Top scorers</SectionTitle>
          {scorers.length ? (
            <ol className="border-t border-obsidian">
              {scorers.map((s, i) => (
                <li key={s.player.id} className="flex items-center gap-4 border-b border-concrete py-3.5">
                  <span className="w-4 text-steel tabular">{i + 1}</span>
                  <TeamCrest team={s.team} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{s.player.name}</p>
                    <Link href={`${base}/teams/${s.team.slug}`} className="truncate text-sm text-steel hover:text-obsidian">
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
  );
}
