import Link from "next/link";
import { Suspense } from "react";
import { loadView, leagueHref, type SP } from "@/lib/league";
import { divisionTables, leaders, playerLines, splitMatches, teamMap } from "@/lib/stats";
import { LeaderCard } from "@/components/LeaderCard";
import { WatchCard } from "@/components/MatchVideo";
import { MatchSpotlight } from "@/components/MatchSpotlight";
import { MatchCard } from "@/components/MatchCard";
import { StandingsTable } from "@/components/StandingsTable";
import { SectionTitle, EmptyState } from "@/components/SectionTitle";
import { TeamCrest } from "@/components/TeamCrest";
import { FormBadges } from "@/components/FormBadges";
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
  // The game to watch: a live one with a stream first, then any live game, then the next one up.
  const watch = v.isCurrent ? (live.find((m) => m.videoUrl) ?? live[0] ?? upcoming[0]) : undefined;
  const railRound = live[0]?.round ?? upcoming[0]?.round;
  const rail = railRound ? scoped.matches.filter((m) => m.round === railRound && m.id !== spot?.id) : [];
  const lastRound = results[0]?.round;
  const lastResults = results.filter((m) => m.round === lastRound && m.id !== spot?.id).slice(0, 6);
  const tables = competition ? divisionTables(scoped, v.compDivisions, competition) : [];
  const lines = playerLines(scoped);
  const teamHref = (t: string) => leagueHref(slug, `teams/${t}`, { season: v.query.season });
  const table = tables[0]?.rows ?? [];
  const done = results.filter((m) => m.homeScore != null && m.awayScore != null);
  const total = (m: (typeof done)[number]) => m.homeScore! + m.awayScore!;
  const margin = (m: (typeof done)[number]) => Math.abs(m.homeScore! - m.awayScore!);
  const goalsAll = done.reduce((n, m) => n + total(m), 0);
  const biggestWin = [...done].sort((a, b) => margin(b) - margin(a) || total(b) - total(a))[0];
  const goalFest = [...done].sort((a, b) => total(b) - total(a) || margin(a) - margin(b)).find((m) => m.id !== biggestWin?.id);
  const formPts = (r: (typeof table)[number]) => r.form.reduce((n, f) => n + (f === "W" ? 3 : f === "D" ? 1 : 0), 0);
  const inForm = [...table].sort((a, b) => formPts(b) - formPts(a) || b.points - a.points)[0];
  const wall = [...table].filter((r) => r.played > 0).sort((a, b) => a.goalsAgainst / a.played - b.goalsAgainst / b.played)[0];
  const cleanSheets = done.reduce((n, m) => n + (m.homeScore === 0 ? 1 : 0) + (m.awayScore === 0 ? 1 : 0), 0);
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
              <MatchSpotlight match={spot} home={tm.get(spot.homeTeamId)!} away={tm.get(spot.awayTeamId)!} tz={tz} leagueSlug={slug} label={spotLabel} accent={league.color} watch={v.isCurrent} />
            </section>
          ) : (
            <EmptyState title="No matches yet">The schedule will appear here once it&apos;s published.</EmptyState>
          )}

          {watch && watch.id !== spot?.id && (
            <section>
              <SectionTitle>Watch</SectionTitle>
              <WatchCard match={watch} home={tm.get(watch.homeTeamId)!} away={tm.get(watch.awayTeamId)!} tz={tz} leagueSlug={slug} />
            </section>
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

          {done.length >= 3 && (
            <section>
              <SectionTitle>Season so far</SectionTitle>
              <dl className="grid grid-cols-2 border-y border-obsidian sm:grid-cols-4">
                {[
                  ["Matches played", `${done.length}`, `of ${scoped.matches.length}`],
                  ["Goals", `${goalsAll}`, "scored"],
                  ["Goals per match", (goalsAll / done.length).toFixed(1), "on average"],
                  ["Clean sheets", `${cleanSheets}`, "kept"],
                ].map(([k, n, sub], i) => (
                  <div key={k} className={`px-4 py-5 ${i % 2 ? "border-l border-concrete" : ""} ${i > 1 ? "border-t border-concrete sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}>
                    <dt className="text-sm text-steel">{k}</dt>
                    <dd className="mt-2 font-display text-4xl tabular leading-none md:text-5xl">{n}</dd>
                    <dd className="mt-1 text-sm text-faint">{sub}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {inForm && formPts(inForm) > 0 && (
                  <Link href={teamHref(inForm.team.slug)} className="group relative overflow-hidden bg-obsidian p-5 text-paper">
                    <div className="pointer-events-none absolute inset-0 opacity-50 transition group-hover:opacity-70" style={{ background: `radial-gradient(ellipse 70% 100% at 100% 0%, ${inForm.team.color}aa, transparent 70%)` }} />
                    <div className="relative flex items-center gap-4">
                      <TeamCrest team={inForm.team} size={56} />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium uppercase tracking-[0.14em] text-paper/60">In form</p>
                        <p className="text-lg font-medium leading-tight">{inForm.team.name}</p>
                        <p className="text-sm text-paper/70">{formPts(inForm)} of the last {inForm.form.length * 3} points</p>
                        <div className="mt-2 min-[420px]:hidden">
                          <FormBadges form={inForm.form} inverse />
                        </div>
                      </div>
                      <div className="hidden min-[420px]:block">
                        <FormBadges form={inForm.form} inverse />
                      </div>
                    </div>
                  </Link>
                )}
                {wall && (
                  <Link href={teamHref(wall.team.slug)} className="group flex items-center gap-4 bg-mist p-5 transition hover:bg-concrete/60">
                    <TeamCrest team={wall.team} size={56} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium uppercase tracking-[0.14em] text-steel">Best defence</p>
                      <p className="text-lg font-medium leading-tight">{wall.team.name}</p>
                      <p className="text-sm text-steel">{wall.goalsAgainst} conceded in {wall.played} matches</p>
                    </div>
                    <span className="font-display text-4xl tabular">{(wall.goalsAgainst / wall.played).toFixed(1)}</span>
                  </Link>
                )}
                {[
                  ["Biggest win", biggestWin],
                  ["Goal fest", goalFest],
                ].map(([label, m]) =>
                  m && typeof m !== "string" ? (
                    <Link key={label as string} href={`/${slug}/m/${m.id}`} className="group bg-mist p-5 transition hover:bg-concrete/60">
                      <p className="flex justify-between text-xs font-medium uppercase tracking-[0.14em] text-steel">
                        <span>{label as string}</span>
                        <span className="normal-case tracking-normal">Matchday {m.round}</span>
                      </p>
                      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <span className="flex min-w-0 items-center justify-end gap-2 text-right">
                          <span className="whitespace-nowrap font-medium">{tm.get(m.homeTeamId)!.shortName ?? tm.get(m.homeTeamId)!.name}</span>
                          <TeamCrest team={tm.get(m.homeTeamId)!} size={36} className="size-7 min-[400px]:size-9" />
                        </span>
                        <span className="bg-obsidian px-3 py-1.5 font-display text-2xl tabular text-paper">
                          {m.homeScore}–{m.awayScore}
                        </span>
                        <span className="flex min-w-0 items-center gap-2">
                          <TeamCrest team={tm.get(m.awayTeamId)!} size={36} className="size-7 min-[400px]:size-9" />
                          <span className="whitespace-nowrap font-medium">{tm.get(m.awayTeamId)!.shortName ?? tm.get(m.awayTeamId)!.name}</span>
                        </span>
                      </div>
                    </Link>
                  ) : null,
                )}
              </div>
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
