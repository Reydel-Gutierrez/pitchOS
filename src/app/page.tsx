import Link from "next/link";
import { getLeagueBundle, getLeagues } from "@/lib/data";
import { splitMatches, teamMap } from "@/lib/stats";
import { computeStandings } from "@/lib/standings";
import { MatchCard } from "@/components/MatchCard";
import { TeamCrest } from "@/components/TeamCrest";
import { PitchLines } from "@/components/Logo";
import { SectionTitle } from "@/components/SectionTitle";

export default async function Home() {
  "use cache";
  const leagues = await getLeagues();
  const featured = leagues[0] ? await getLeagueBundle(leagues[0].slug) : null;

  if (!featured) {
    return (
      <section className="bg-obsidian text-paper">
        <div className="mx-auto max-w-[1440px] px-5 py-24 md:px-12">
          <h1 className="display text-[44px] md:text-[76px]">Your league starts here</h1>
          <p className="mt-4 max-w-lg text-paper/70">No leagues yet. Sign in as an admin to create the first one.</p>
          <Link href="/login" className="btn-inverse mt-8">Sign in</Link>
        </div>
      </section>
    );
  }

  const { league } = featured;
  const tm = teamMap(featured);
  const { live, upcoming, results } = splitMatches(featured.matches);
  const spotlight = [...live, ...upcoming].slice(0, 4);
  const latest = results.slice(0, 4);
  const top = computeStandings(featured.teams, featured.matches, league).slice(0, 5);
  const base = `/l/${league.slug}`;

  return (
    <>
      <section className="relative overflow-hidden bg-obsidian text-paper">
        <PitchLines className="pointer-events-none absolute inset-0 h-full w-full text-paper/[0.08]" />
        <div className="relative mx-auto flex min-h-[72svh] max-w-[1440px] flex-col justify-end px-5 pb-12 pt-24 md:min-h-[640px] md:px-12 md:pb-20">
          <p className="text-base font-medium text-paper/70">
            {live.length ? (
              <span className="inline-flex items-center gap-2">
                <span className="size-2 rounded-full bg-live animate-pulse-live" /> {live.length} match{live.length > 1 ? "es" : ""} live now
              </span>
            ) : (
              `Season ${league.season}`
            )}
          </p>
          <h1 className="display mt-4 max-w-5xl text-[52px] sm:text-7xl md:text-[96px]">{league.name}</h1>
          <p className="mt-5 max-w-xl text-lg text-paper/70">{league.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`${base}/matches`} className="btn-inverse">Fixtures &amp; results</Link>
            <Link href={`${base}/table`} className="btn border border-paper/40 text-paper hover:border-paper">Standings</Link>
          </div>
        </div>
      </section>

      {/* Team strip: the only color on the page comes from the clubs themselves */}
      <section className="border-b border-concrete">
        <div className="no-scrollbar mx-auto flex max-w-[1440px] gap-6 overflow-x-auto px-5 py-5 md:px-12">
          {featured.teams.map((t) => (
            <Link key={t.id} href={`${base}/teams/${t.slug}`} className="flex shrink-0 items-center gap-2.5 text-sm font-medium hover:text-steel">
              <TeamCrest team={t} size={28} />
              {t.name}
            </Link>
          ))}
        </div>
      </section>

      <main className="mx-auto max-w-[1440px] space-y-16 px-5 py-12 md:px-12 md:py-16">
        <div className="grid gap-12 lg:grid-cols-[1fr_400px] lg:gap-16">
          <div className="space-y-12">
            {spotlight.length > 0 && (
              <section>
                <SectionTitle href={`${base}/matches`}>{live.length ? "Live & up next" : "Up next"}</SectionTitle>
                <div className="grid gap-3 sm:grid-cols-2">
                  {spotlight.map((m) => (
                    <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={league.timezone} />
                  ))}
                </div>
              </section>
            )}
            {latest.length > 0 && (
              <section>
                <SectionTitle href={`${base}/matches`}>Latest results</SectionTitle>
                <div className="grid gap-3 sm:grid-cols-2">
                  {latest.map((m) => (
                    <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={league.timezone} />
                  ))}
                </div>
              </section>
            )}
          </div>
          <aside>
            <SectionTitle href={`${base}/table`} linkLabel="Full table">Top of the table</SectionTitle>
            <ol className="border-t border-obsidian">
              {top.map((r) => (
                <li key={r.team.id}>
                  <Link href={`${base}/teams/${r.team.slug}`} className="flex items-center gap-4 border-b border-concrete py-3.5 hover:bg-mist">
                    <span className="w-4 text-steel tabular">{r.position}</span>
                    <TeamCrest team={r.team} size={26} />
                    <span className="flex-1 truncate font-medium">{r.team.name}</span>
                    <span className="text-sm text-steel tabular">{r.played} GP</span>
                    <span className="w-8 text-right font-display text-2xl tabular">{r.points}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </aside>
        </div>

        {leagues.length > 1 && (
          <section>
            <SectionTitle>All leagues</SectionTitle>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {leagues.map((l) => (
                <Link key={l.id} href={`/l/${l.slug}`} className="group relative block overflow-hidden bg-obsidian p-6 text-paper">
                  <PitchLines className="pointer-events-none absolute inset-0 h-full w-full text-paper/[0.06] transition group-hover:scale-105" />
                  <p className="relative text-sm text-paper/70">Season {l.season}</p>
                  <p className="display relative mt-10 text-3xl">{l.name}</p>
                  <p className="relative mt-2 text-sm text-paper/70">{l.teamCount} teams</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </>
  );
}

