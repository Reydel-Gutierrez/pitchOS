import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { currentSeason, getLeagueTeams, getSeasonData } from "@/lib/data";
import { loadView, leagueHref, scopeToCompetition, type SP } from "@/lib/league";
import { divisionTables, splitMatches, teamMap, teamRow, playerLines } from "@/lib/stats";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { TeamCrest } from "@/components/TeamCrest";
import { FixtureRow } from "@/components/FixtureRow";
import { FormBadges } from "@/components/FormBadges";
import { SectionTitle, EmptyState } from "@/components/SectionTitle";
import { PageSkeleton } from "@/components/Skeleton";
import { ViewHeader } from "@/components/ViewHeader";
import { FollowButton } from "@/components/FollowButton";

export const metadata: Metadata = { title: "Team" };

const POS = { GK: "Goalkeepers", DF: "Defenders", MF: "Midfielders", FW: "Forwards" } as const;

export default function TeamPage({ params, searchParams }: PageProps<"/[league]/teams/[team]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TeamView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function TeamView({ params, searchParams }: { params: Promise<{ league: string; team: string }>; searchParams: Promise<SP> }) {
  const { team: teamSlug } = await params;
  const v = await loadView(params, searchParams);
  const team = (await getLeagueTeams(v.league.id)).find((t) => t.slug === teamSlug);
  if (!team) notFound();
  const tz = v.league.timezone;
  const slug = v.league.slug;
  const b = v.data; // whole season: a team's fixtures across every competition
  const tm = teamMap(b);
  const tables = v.competition ? divisionTables(v.scoped, v.compDivisions, v.competition) : [];
  const where = teamRow(tables, team.id);
  const mine = b.matches.filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id);
  const { live, results, upcoming } = splitMatches(mine);
  const squad = b.players.filter((p) => p.teamId === team.id);
  const statBy = new Map(playerLines(b).map((s) => [s.player.id, s]));

  // History: final place in every season this club played.
  const history = await Promise.all(
    v.seasons.map(async (s) => {
      const d = await getSeasonData(v.league.id, s.id);
      const entry = d.entries.find((e) => e.teamId === team.id);
      if (!entry) return null;
      const comp = v.competitions.find((c) => c.seasonId === s.id && v.divisions.some((dv) => dv.id === entry.divisionId && dv.competitionId === c.id));
      if (!comp) return null;
      const divs = v.divisions.filter((dv) => dv.competitionId === comp.id);
      const r = teamRow(divisionTables(scopeToCompetition(d, comp.id), divs, comp), team.id);
      return r ? { season: s, division: r.division, row: r.row, teams: r.rows.length } : null;
    }),
  );

  return (
    <div className="space-y-12">
      <ViewHeader view={v} path={`teams/${team.slug}`} />
      <section className="relative isolate -mx-5 overflow-hidden bg-obsidian px-5 py-10 text-paper md:-mx-12 md:px-12 md:py-14">
        <div
          className="absolute inset-0 -z-10 opacity-70"
          style={{ background: `radial-gradient(ellipse 55% 120% at 10% 50%, ${team.color}, transparent 70%), radial-gradient(ellipse 35% 80% at 100% 0%, ${team.color2}55, transparent 70%)` }}
        />
        <TeamCrest team={team} size={420} className="pointer-events-none absolute -right-16 top-1/2 -z-10 hidden size-[420px] -translate-y-1/2 opacity-[0.08] grayscale md:block" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
          <TeamCrest team={team} size={144} className="size-24 drop-shadow-[0_14px_30px_rgba(0,0,0,0.5)] md:size-36" />
          <div className="min-w-0">
            <p className="text-sm text-paper/65">{team.coach ? `Coach ${team.coach}` : v.league.name}</p>
            <h2 className="display mt-1 text-4xl leading-[0.95] [overflow-wrap:anywhere] min-[400px]:text-5xl md:text-7xl">{team.name}</h2>
            <div className="mt-5">
              <Suspense fallback={null}>
                <FollowButton kind="team" targetId={team.id} inverse />
              </Suspense>
            </div>
          </div>
        </div>
        {where && (
          <dl className="mt-10 grid grid-cols-3 gap-y-6 border-t border-paper/15 pt-6 md:grid-cols-6">
            {[
              ["Position", where.row.position],
              ["Points", where.row.points],
              ["Played", where.row.played],
              ["W-D-L", `${where.row.won}-${where.row.drawn}-${where.row.lost}`],
              ["Goals", `${where.row.goalsFor}:${where.row.goalsAgainst}`],
            ].map(([k, val]) => (
              <div key={k as string}>
                <dd className="font-display text-3xl tabular md:text-4xl">{val}</dd>
                <dt className="mt-1 text-xs uppercase tracking-[0.12em] text-paper/55">{k}</dt>
              </div>
            ))}
            <div className="col-span-3 sm:col-span-1">
              <dd className="flex h-9 items-center md:h-10">{where.row.form.length ? <FormBadges form={where.row.form.slice(-5)} inverse /> : "–"}</dd>
              <dt className="mt-1 text-xs uppercase tracking-[0.12em] text-paper/55">Form</dt>
            </div>
          </dl>
        )}
      </section>

      {!where && <EmptyState title={`Not playing in ${v.season.name}`}>Pick another season above to see this club&apos;s record.</EmptyState>}

      <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <div className="space-y-12">
          {[...live, ...upcoming].length > 0 && (
            <section>
              <SectionTitle>Fixtures</SectionTitle>
              <div className="divide-y divide-concrete border-y border-obsidian">
                {[...live, ...upcoming].slice(0, 6).map((m) => (
                  <FixtureRow key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} leagueSlug={slug} showDate />
                ))}
              </div>
            </section>
          )}
          {results.length > 0 && (
            <section>
              <SectionTitle>Results</SectionTitle>
              <div className="divide-y divide-concrete border-y border-obsidian">
                {results.map((m) => (
                  <FixtureRow key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} leagueSlug={slug} showDate />
                ))}
              </div>
            </section>
          )}
        </div>
        <aside className="space-y-12">
          <section>
            <SectionTitle>Squad · {v.season.name}</SectionTitle>
            {squad.length ? (
              <div className="space-y-8">
                {(Object.keys(POS) as (keyof typeof POS)[]).map((p) => {
                  const group = squad.filter((s) => s.position === p);
                  if (!group.length) return null;
                  return (
                    <div key={p}>
                      <p className="mb-2 text-sm text-steel">{POS[p]}</p>
                      <ul className="border-t border-obsidian">
                        {group.map((pl) => (
                          <li key={pl.id} className="flex items-center gap-3 border-b border-concrete py-2.5">
                            <PlayerPhoto player={pl} team={team} size={40} badge={false} />
                            <span className="min-w-0 flex-1">
                              <span className="block font-medium leading-tight">{pl.name}</span>
                              <span className="text-sm text-steel">#{pl.number ?? "–"}</span>
                            </span>
                            <span className="flex gap-4 text-sm tabular text-steel">
                              <span title="Goals"><b className="font-medium text-obsidian">{statBy.get(pl.id)?.goals ?? 0}</b> G</span>
                              <span title="Assists"><b className="font-medium text-obsidian">{statBy.get(pl.id)?.assists ?? 0}</b> A</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
                {squad.some((s) => !s.position) && (
                  <ul className="border-t border-obsidian">
                    {squad.filter((s) => !s.position).map((pl) => (
                      <li key={pl.id} className="flex items-center gap-3 border-b border-concrete py-2.5">
                        <PlayerPhoto player={pl} team={team} size={40} badge={false} />
                        <span className="font-medium">{pl.name}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <EmptyState title="Squad not listed" />
            )}
          </section>
          {history.some(Boolean) && (
            <section>
              <SectionTitle>History</SectionTitle>
              <ul className="border-t border-obsidian">
                {history.filter((h) => h !== null).map((h) => (
                  <li key={h.season.id}>
                    <Link
                      href={leagueHref(slug, `teams/${team.slug}`, { season: h.season.id === currentSeason(v.seasons)?.id ? undefined : h.season.slug })}
                      className="flex items-center justify-between gap-4 border-b border-concrete py-3 hover:bg-mist"
                    >
                      <span className="font-medium">{h.season.name}</span>
                      <span className="text-sm text-steel">
                        {h.division ? `${h.division.name} · ` : ""}
                        {h.row.position} of {h.teams} · {h.row.points} pts
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
