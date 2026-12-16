import Link from "next/link";
import { LeagueMark } from "@/components/LeagueMark";
import { getLeagueCards, getPlatformLive } from "@/lib/data";
import { PitchLines } from "@/components/Logo";
import { LeagueTile } from "@/components/LeagueTile";
import { SearchBox } from "@/components/SearchBox";
import { SectionTitle } from "@/components/SectionTitle";
import { TeamCrest } from "@/components/TeamCrest";
import { StatusPill } from "@/components/StatusPill";

export default async function PlatformHome() {
  "use cache";
  const [leagues, live] = await Promise.all([getLeagueCards(), getPlatformLive()]);
  const cities = [...new Set(leagues.map((l) => l.city).filter((c): c is string => !!c))].sort();

  return (
    <>
      <section className="relative overflow-hidden bg-obsidian text-paper">
        <PitchLines className="pointer-events-none absolute inset-0 h-full w-full text-paper/[0.08]" />
        <div className="relative mx-auto flex min-h-[72svh] max-w-[1440px] flex-col justify-end px-5 pb-12 pt-24 md:min-h-[600px] md:px-12 md:pb-20">
          <p className="text-base font-medium text-paper/70">
            {live.length ? (
              <span className="inline-flex items-center gap-2">
                <span className="size-2 rounded-full bg-live animate-pulse-live" /> {live.length} match{live.length > 1 ? "es" : ""} live right now
              </span>
            ) : (
              `${leagues.length} league${leagues.length === 1 ? "" : "s"} on PitchOS`
            )}
          </p>
          <h1 className="display mt-4 max-w-5xl text-[52px] sm:text-7xl md:text-[96px]">Every league. Every goal.</h1>
          <p className="mt-5 max-w-xl text-lg text-paper/70">Live scores, fixtures, standings and stats for amateur soccer leagues. Free to follow, no account needed.</p>
          <div className="mt-8">
            <SearchBox inverse />
          </div>
          {cities.length > 1 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {cities.map((c) => (
                <Link key={c} href={`/search?city=${encodeURIComponent(c)}`} className="rounded-full border border-paper/30 px-4 py-1.5 text-sm text-paper/80 hover:border-paper hover:text-paper">
                  {c}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {live.length > 0 && (
        <section className="border-b border-concrete">
          <div className="mx-auto max-w-[1440px] px-5 py-6 md:px-12">
            <p className="mb-3 text-sm font-medium">Live now</p>
            <div className="no-scrollbar -mx-5 flex gap-3 overflow-x-auto px-5 md:-mx-12 md:px-12">
              {live.map(({ match, league, home, away }) => (
                <Link key={match.id} href={`/${league.slug}/m/${match.id}`} className="w-72 shrink-0 bg-mist p-4 transition hover:bg-concrete/70">
                  <div className="mb-3 flex items-center justify-between gap-2 text-sm text-steel">
                    <span className="flex min-w-0 items-center gap-2">
                      <LeagueMark league={league} className="size-5" />
                      <span className="truncate">{league.name}</span>
                    </span>
                    <StatusPill status="live" />
                  </div>
                  {[[home, match.homeScore], [away, match.awayScore]].map(([t, s]) => (
                    <div key={(t as typeof home).id} className="flex items-center gap-3 py-1">
                      <TeamCrest team={t as typeof home} size={22} />
                      <span className="flex-1 truncate font-medium">{(t as typeof home).name}</span>
                      <span className="font-display text-xl tabular">{(s as number | null) ?? 0}</span>
                    </div>
                  ))}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <main className="mx-auto max-w-[1440px] space-y-20 px-5 py-12 md:px-12 md:py-16">
        <section>
          <SectionTitle href="/search" linkLabel="Browse all">
            Leagues
          </SectionTitle>
          {leagues.length ? (
            <div className="grid gap-x-3 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
              {leagues.map((l) => (
                <LeagueTile key={l.id} league={l} />
              ))}
            </div>
          ) : (
            <p className="text-steel">No leagues yet.</p>
          )}
        </section>

        <section className="grid gap-10 border-t border-obsidian pt-10 md:grid-cols-3">
          <div>
            <p className="display text-4xl">Run your league</p>
          </div>
          <div className="space-y-6 md:col-span-2 md:grid md:grid-cols-3 md:gap-8 md:space-y-0">
            {[
              ["Schedule in one click", "Round-robin fixtures for every division, home and away, with fields and kick-off times."],
              ["Score from the sideline", "Big buttons for live scores, goals and cards. Tables and stats update for everyone instantly."],
              ["Your brand, your page", "Your logo, banner and address, every season kept for history."],
            ].map(([h, b]) => (
              <div key={h}>
                <p className="text-lg font-medium">{h}</p>
                <p className="mt-2 text-steel">{b}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
