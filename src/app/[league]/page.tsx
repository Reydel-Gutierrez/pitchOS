import Link from "next/link";
import { Suspense } from "react";
import { loadView, leagueHref, type SP } from "@/lib/league";
import { divisionTables, leaders, playerLines, splitMatches, teamMap } from "@/lib/stats";
import { LeaderCard } from "@/components/LeaderCard";
import { MatchSpotlight } from "@/components/MatchSpotlight";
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
  const spot = live[0] ?? upcoming[0] ?? results[0];
  const spotLabel = live[0] ? "Live now" : upcoming[0] ? "Next up" : "Latest result";
  const railRound = live[0]?.round ?? upcoming[0]?.round;
  const rail = railRound ? scoped.matches.filter((m) => m.round === railRound && m.id !== spot?.id) : [];
  const lastRound = results[0]?.round;
  const lastResults = results.filter((m) => m.round === lastRound && m.id !== spot?.id).slice(0, 6);
  const tables = competition ? divisionTables(scoped, v.compDivisions, competition) : [];
  const lines = playerLines(scoped);
  const teamHref = (t: string) => leagueHref(slug, `teams/${t}`, { season: v.query.season });
  const clubs = [...scoped.teams].sort((a, b) => a.name.localeCompare(b.name));
  const card = (m: (typeof scoped.matches)[number]) => (
    <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} leagueSlug={slug} />
  );

  return (
    <>
      <ViewHeader view={v} path="" />
      <div className="grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
        <div className="min-w-0 space-y-14">
          {spot ? (
            <section className="animate-rise">
              <MatchSpotlight match={spot} home={tm.get(spot.homeTeamId)!} away={tm.get(spot.awayTeamId)!} tz={tz} leagueSlug={slug} label={spotLabel} accent={league.color} />
            </section>
          ) : (
            <EmptyState title="No matches yet">The schedule will appear here once it&apos;s published.</EmptyState>
          )}

          {rail.length > 0 && (
            <section>
              <SectionTitle href={leagueHref(slug, "matches", v.query)}>{`Matchday ${railRound}`}</SectionTitle>
              <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 md:mx-0 md:px-0">
                {rail.map((m) => (
                  <div key={m.id} className="w-[280px] shrink-0 snap-start">
                    {card(m)}
                  </div>
                ))}
              </div>
            </section>
          )}

          {lastResults.length > 0 && (
            <section>
              <SectionTitle href={leagueHref(slug, "matches", v.query)}>{`${v.isCurrent ? "Latest results" : "Final matchday"} · Matchday ${lastRound}`}</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">{lastResults.map(card)}</div>
            </section>
          )}

          <section>
            <SectionTitle href={leagueHref(slug, "stats", v.query)} linkLabel="All stats">
              Season leaders
            </SectionTitle>
            <div className="grid gap-4 md:grid-cols-2">
              <LeaderCard title="Goals" rows={leaders(lines, "goals")} href={leagueHref(slug, "stats", { ...v.query, stat: "goals" })} teamHref={teamHref} limit={4} />
              <LeaderCard title="Assists" rows={leaders(lines, "assists")} href={leagueHref(slug, "stats", { ...v.query, stat: "assists" })} teamHref={teamHref} limit={4} />
            </div>
          </section>

          {v.isCurrent && v.news.length > 0 && (
            <section>
              <SectionTitle>News</SectionTitle>
              <div className="grid gap-3 md:grid-cols-2">
                {v.news.slice(0, 4).map((n, i) => (
                  <article key={n.id} className={i === 0 ? "bg-obsidian p-6 text-paper md:col-span-2" : "bg-mist p-6"}>
                    <p className={i === 0 ? "text-sm text-paper/60" : "text-sm text-steel"}>
                      {fmtDay(n.createdAt, tz)}
                      {n.pinned && " · Pinned"}
                    </p>
                    <h3 className={i === 0 ? "display mt-2 text-3xl" : "mt-2 text-xl font-medium"}>{n.title}</h3>
                    <p className={i === 0 ? "mt-3 max-w-2xl leading-relaxed text-paper/75" : "mt-2 leading-relaxed text-steel"}>{n.body}</p>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-12 lg:sticky lg:top-24 lg:self-start">
          {tables.map((t) => (
            <section key={t.division?.id ?? "all"}>
              <SectionTitle href={leagueHref(slug, "table", v.query)} linkLabel="Full table">
                {tables.length > 1 && t.division ? t.division.name : "Table"}
              </SectionTitle>
              <StandingsTable rows={t.rows} leagueSlug={slug} seasonQuery={v.query.season} compact promotion={competition?.playoffSpots ?? 0} />
            </section>
          ))}
        </aside>
      </div>

      {clubs.length > 0 && (
        <section className="mt-16 border-t border-obsidian pt-6">
          <SectionTitle href={leagueHref(slug, "teams", v.query)} linkLabel="All teams">
            The clubs
          </SectionTitle>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {clubs.map((t) => (
              <Link key={t.id} href={teamHref(t.slug)} className="group flex flex-col items-center gap-3 bg-mist px-3 py-6 text-center transition hover:bg-concrete/70">
                <TeamCrest team={t} size={56} className="transition duration-300 group-hover:scale-110" />
                <span className="line-clamp-2 text-sm font-medium leading-tight">{t.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
