import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { currentSeason, getLeagueTeams, getSeasonData } from "@/lib/data";
import { loadView, leagueHref, scopeToCompetition, type SP } from "@/lib/league";
import { divisionTables, splitMatches, teamMap, teamRow, playerLines } from "@/lib/stats";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { TeamCrest } from "@/components/TeamCrest";
import { MatchCard } from "@/components/MatchCard";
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
      <section className="relative -mx-5 overflow-hidden px-5 py-10 md:-mx-12 md:px-12 md:py-14" style={{ background: team.color }}>
        <div className="absolute -right-20 -top-10 h-[140%] w-1/2 rotate-12 opacity-25" style={{ background: team.color2 }} aria-hidden />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <TeamCrest team={team} size={112} />
          <div className="bg-paper p-5 sm:ml-2">
            <h2 className="display text-4xl md:text-6xl">{team.name}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <p className="text-steel">{team.coach ? `Coach ${team.coach}` : v.league.name}</p>
              <Suspense fallback={null}>
                <FollowButton kind="team" targetId={team.id} />
              </Suspense>
            </div>
          </div>
        </div>
      </section>

      {where ? (
        <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
          <Tile label={where.division && tables.length > 1 ? where.division.name : "Position"} value={where.row.position} />
          <Tile label="Points" value={where.row.points} />
          <Tile label="Played" value={where.row.played} />
          <Tile label="W-D-L" value={`${where.row.won}-${where.row.drawn}-${where.row.lost}`} />
          <Tile label="Goals" value={`${where.row.goalsFor}:${where.row.goalsAgainst}`} />
          <div className="bg-mist p-4">
            <p className="text-sm text-steel">Form</p>
            <div className="mt-3">{where.row.form.length ? <FormBadges form={where.row.form} /> : <span className="text-steel">–</span>}</div>
          </div>
        </div>
      ) : (
        <EmptyState title={`Not playing in ${v.season.name}`}>Pick another season above to see this club&apos;s record.</EmptyState>
      )}

      <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <div className="space-y-12">
          {[...live, ...upcoming].length > 0 && (
            <section>
              <SectionTitle>Fixtures</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {[...live, ...upcoming].slice(0, 6).map((m) => (
                  <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} leagueSlug={slug} highlightTeamId={team.id} />
                ))}
              </div>
            </section>
          )}
          {results.length > 0 && (
            <section>
              <SectionTitle>Results</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {results.map((m) => (
                  <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} leagueSlug={slug} highlightTeamId={team.id} />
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
                              <span className="block truncate font-medium">{pl.name}</span>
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

function Tile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-mist p-4">
      <p className="truncate text-sm text-steel">{label}</p>
      <p className="tabular mt-2 font-display text-3xl font-medium">{value}</p>
    </div>
  );
}
