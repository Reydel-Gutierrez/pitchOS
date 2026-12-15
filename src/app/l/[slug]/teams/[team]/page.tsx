import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getLeagueBundle } from "@/lib/data";
import { computeStandings } from "@/lib/standings";
import { splitMatches, teamMap, topScorers } from "@/lib/stats";
import { TeamCrest } from "@/components/TeamCrest";
import { MatchCard } from "@/components/MatchCard";
import { FormBadges } from "@/components/FormBadges";
import { SectionTitle, EmptyState } from "@/components/SectionTitle";
import { PageSkeleton } from "@/components/Skeleton";

export const metadata: Metadata = { title: "Team" };

const POS = { GK: "Goalkeepers", DF: "Defenders", MF: "Midfielders", FW: "Forwards" } as const;

export default function TeamPage({ params }: PageProps<"/l/[slug]/teams/[team]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TeamView params={params} />
    </Suspense>
  );
}

async function TeamView({ params }: { params: Promise<{ slug: string; team: string }> }) {
  const { slug, team: teamSlug } = await params;
  const b = await getLeagueBundle(slug);
  const team = b?.teams.find((t) => t.slug === teamSlug);
  if (!b || !team) notFound();
  const tz = b.league.timezone;
  const tm = teamMap(b);
  const row = computeStandings(b.teams, b.matches, b.league).find((r) => r.team.id === team.id)!;
  const mine = b.matches.filter((m) => m.homeTeamId === team.id || m.awayTeamId === team.id);
  const { live, results, upcoming } = splitMatches(mine);
  const squad = b.players.filter((p) => p.teamId === team.id);
  const goalsBy = new Map(topScorers(b).map((s) => [s.player.id, s.goals]));

  return (
    <div className="space-y-12">
      <section className="relative -mx-5 -mt-10 overflow-hidden px-5 py-10 md:-mx-12 md:-mt-12 md:px-12 md:py-14" style={{ background: team.color }}>
        <div className="absolute -right-20 -top-10 h-[140%] w-1/2 rotate-12 opacity-25" style={{ background: team.color2 }} aria-hidden />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <TeamCrest team={team} size={112} />
          <div className="rounded-none bg-paper p-5 sm:ml-2">
            <h2 className="display text-4xl md:text-6xl">{team.name}</h2>
            <p className="mt-2 text-steel">{team.coach ? `Coach ${team.coach}` : b.league.name}</p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
        <Tile label="Position" value={row.position} />
        <Tile label="Points" value={row.points} />
        <Tile label="Played" value={row.played} />
        <Tile label="W-D-L" value={`${row.won}-${row.drawn}-${row.lost}`} />
        <Tile label="Goals" value={`${row.goalsFor}:${row.goalsAgainst}`} />
        <div className="bg-mist p-4">
          <p className="text-sm text-steel">Form</p>
          <div className="mt-3">{row.form.length ? <FormBadges form={row.form} /> : <span className="text-steel">–</span>}</div>
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <div className="space-y-12">
          {[...live, ...upcoming].length > 0 && (
            <section>
              <SectionTitle>Fixtures</SectionTitle>
              <div className="grid gap-3 sm:grid-cols-2">
                {[...live, ...upcoming].slice(0, 6).map((m) => (
                  <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} highlightTeamId={team.id} />
                ))}
              </div>
            </section>
          )}
          <section>
            <SectionTitle>Results</SectionTitle>
            {results.length ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {results.map((m) => (
                  <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={tz} highlightTeamId={team.id} />
                ))}
              </div>
            ) : (
              <EmptyState title="No results yet" />
            )}
          </section>
        </div>
        <aside>
          <SectionTitle>Squad</SectionTitle>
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
                        <li key={pl.id} className="flex items-center gap-4 border-b border-concrete py-3">
                          <span className="w-6 text-steel tabular">{pl.number ?? "–"}</span>
                          <span className="flex-1 font-medium">{pl.name}</span>
                          {goalsBy.get(pl.id) ? <span className="text-sm tabular">⚽ {goalsBy.get(pl.id)}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              {squad.some((s) => !s.position) && (
                <ul className="border-t border-obsidian">
                  {squad.filter((s) => !s.position).map((pl) => (
                    <li key={pl.id} className="flex gap-4 border-b border-concrete py-3">
                      <span className="w-6 text-steel tabular">{pl.number ?? "–"}</span>
                      <span className="font-medium">{pl.name}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <EmptyState title="Squad not listed" />
          )}
        </aside>
      </div>
    </div>
  );
}

function Tile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="bg-mist p-4">
      <p className="text-sm text-steel">{label}</p>
      <p className="tabular mt-2 font-display text-3xl font-medium">{value}</p>
    </div>
  );
}
