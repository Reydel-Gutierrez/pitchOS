import Link from "next/link";
import { ArrowRight, CalendarCheck, Palette, Smartphone } from "lucide-react";
import { currentSeason, getLeagueCards, getLeagueMeta, getPlatformLive, getSeasonData, type LeagueCard } from "@/lib/data";
import { divisionTables, leaders, playerLines, splitMatches, teamMap, type PlayerLine } from "@/lib/stats";
import { scopeToCompetition } from "@/lib/league";
import { mediaUrl } from "@/lib/media";
import { LeagueMark } from "@/components/LeagueMark";
import { LeagueTile } from "@/components/LeagueTile";
import { PitchLines } from "@/components/Logo";
import { SearchBox } from "@/components/SearchBox";
import { TeamCrest } from "@/components/TeamCrest";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import type { Match, Team } from "@/db/schema";

type Tick = { match: Match; league: LeagueCard; home: Team; away: Team };

/** Everything the front page shows, from the same cached league data the league pages use. */
async function platformData(leagues: LeagueCard[]) {
  const per = await Promise.all(
    leagues.map(async (league) => {
      const meta = await getLeagueMeta(league.slug);
      const season = meta && currentSeason(meta.seasons);
      if (!meta || !season) return null;
      const data = await getSeasonData(league.id, season.id);
      return { league, meta, season, data };
    }),
  );
  const ok = per.filter((x) => x !== null);
  const ticks: Tick[] = [];
  const players: (PlayerLine & { league: LeagueCard })[] = [];
  let teams = 0;
  let played = 0;
  let goals = 0;
  for (const { league, data } of ok) {
    const tm = teamMap(data);
    const { live, results } = splitMatches(data.matches);
    for (const m of [...live, ...results.slice(0, 4)]) ticks.push({ match: m, league, home: tm.get(m.homeTeamId)!, away: tm.get(m.awayTeamId)! });
    for (const p of playerLines(data)) players.push({ ...p, league });
    teams += new Set(data.entries.map((e) => e.teamId)).size;
    for (const m of data.matches)
      if (m.status === "finished" || m.status === "live") {
        if (m.status === "finished") played++;
        goals += (m.homeScore ?? 0) + (m.awayScore ?? 0);
      }
  }
  ticks.sort((a, b) => (a.match.status === "live" ? 0 : 1) - (b.match.status === "live" ? 0 : 1) || (b.match.kickoff?.getTime() ?? 0) - (a.match.kickoff?.getTime() ?? 0));
  const scorers = leaders(players, "goals").slice(0, 4) as (ReturnType<typeof leaders>[number] & { league: LeagueCard })[];
  const featured = ok.find((x) => x.league.featured) ?? ok[0];
  return { ticks, scorers, featured, totals: { leagues: leagues.length, teams, played, goals } };
}

export default async function PlatformHome() {
  "use cache";
  const [leagues, live] = await Promise.all([getLeagueCards(), getPlatformLive()]);
  const { ticks, scorers, featured, totals } = await platformData(leagues);
  const cities = [...new Set(leagues.map((l) => l.city).filter((c): c is string => !!c))].sort();
  const constellation = leagues.slice(0, 5);
  const spots = [
    "left-[10%] top-[6%] size-52 [animation-delay:0s]",
    "right-[2%] top-[18%] size-40 [animation-delay:-2s]",
    "right-[12%] bottom-[0%] size-44 [animation-delay:-4s]",
    "left-[2%] bottom-[2%] size-28 [animation-delay:-1s]",
    "left-[38%] top-[38%] size-24 [animation-delay:-3s]",
  ];

  return (
    <>
      {/* ───────── Hero ───────── */}
      <section className="relative isolate overflow-hidden bg-obsidian text-paper">
        <div
          className="absolute inset-0 -z-10 opacity-70"
          style={{
            background: constellation
              .slice(0, 3)
              .map((l, i) => `radial-gradient(ellipse 45% 60% at ${[85, 60, 100][i]}% ${[20, 100, 80][i]}%, ${l.color}66, transparent 70%)`)
              .join(", "),
          }}
        />
        <PitchLines className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-paper/[0.06]" />
        <div className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-14 pt-14 md:px-12 md:pb-20 md:pt-20 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            {/* Phone: the crests lead */}
            <div className="mb-8 flex -space-x-3 lg:hidden">
              {constellation.map((l) => (
                <LeagueMark key={l.id} league={l} className="size-16 drop-shadow-[0_8px_18px_rgba(0,0,0,0.5)]" />
              ))}
            </div>
            <p className="text-base font-medium text-paper/70">
              {live.length ? (
                <span className="inline-flex items-center gap-2">
                  <span className="size-2 rounded-full bg-live animate-pulse-live" /> {live.length} match{live.length > 1 ? "es" : ""} live right now
                </span>
              ) : (
                "The home of grassroots soccer"
              )}
            </p>
            <h1 className="display mt-4 text-[54px] leading-[0.9] sm:text-7xl md:text-[104px]">
              Every league.
              <br />
              Every goal.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-paper/70">Live scores, fixtures, standings and stats for amateur soccer leagues. Free to follow, no account needed.</p>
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
            <dl className="mt-12 grid max-w-xl grid-cols-4 border-t border-paper/15 pt-5">
              {[
                ["Leagues", totals.leagues],
                ["Teams", totals.teams],
                ["Matches", totals.played],
                ["Goals", totals.goals],
              ].map(([k, v]) => (
                <div key={k}>
                  <dd className="font-display text-3xl tabular md:text-4xl">{v}</dd>
                  <dt className="mt-1 text-xs uppercase tracking-[0.12em] text-paper/55">{k}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Desktop: a floating constellation of league crests, with the live game on glass */}
          <div className="relative hidden h-[520px] lg:block">
            {constellation.map((l, i) => (
              <Link key={l.id} href={`/${l.slug}`} className={`absolute animate-float transition hover:scale-105 ${spots[i]}`} aria-label={l.name}>
                <LeagueMark league={l} className="size-full drop-shadow-[0_20px_40px_rgba(0,0,0,0.55)]" />
              </Link>
            ))}
            {live[0] && (
              <Link
                href={`/${live[0].league.slug}/m/${live[0].match.id}`}
                className="absolute bottom-[4%] left-[0%] w-72 border border-paper/15 bg-paper/10 p-4 backdrop-blur-md transition hover:bg-paper/15"
              >
                <div className="mb-3 flex items-center justify-between text-xs text-paper/70">
                  <span className="truncate">{live[0].league.name}</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-live px-2 py-0.5 font-medium text-paper">
                    <span className="size-1.5 rounded-full bg-paper animate-pulse-live" /> Live
                  </span>
                </div>
                {[
                  [live[0].home, live[0].match.homeScore],
                  [live[0].away, live[0].match.awayScore],
                ].map(([t, s]) => (
                  <div key={(t as Team).id} className="flex items-center gap-3 py-1">
                    <TeamCrest team={t as Team} size={24} />
                    <span className="flex-1 truncate font-medium">{(t as Team).name}</span>
                    <span className="font-display text-2xl tabular">{(s as number | null) ?? 0}</span>
                  </div>
                ))}
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ───────── Score ticker ───────── */}
      {ticks.length > 0 && (
        <section className="overflow-hidden border-b border-concrete bg-paper" aria-label="Live scores and latest results">
          <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0" aria-hidden={copy === 1}>
                {ticks.map(({ match, league, home, away }) => (
                  <li key={match.id + copy}>
                    <Link href={`/${league.slug}/m/${match.id}`} className="flex items-center gap-3 border-r border-concrete px-6 py-4 hover:bg-mist" tabIndex={copy ? -1 : undefined}>
                      <LeagueMark league={league} className="size-6" />
                      {match.status === "live" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-live">
                          <span className="size-1.5 rounded-full bg-live animate-pulse-live" /> LIVE
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-steel">FT</span>
                      )}
                      <TeamCrest team={home} size={20} />
                      <span className="text-sm font-medium">{home.shortName}</span>
                      <span className="font-display text-lg tabular">
                        {match.homeScore}–{match.awayScore}
                      </span>
                      <span className="text-sm font-medium">{away.shortName}</span>
                      <TeamCrest team={away} size={20} />
                    </Link>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </section>
      )}

      <main className="mx-auto max-w-[1440px] space-y-24 px-5 py-14 md:px-12 md:py-20">
        {/* ───────── Leagues ───────── */}
        <section>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.14em] text-steel">Discover</p>
              <h2 className="display mt-2 text-4xl md:text-6xl">Leagues on PitchOS</h2>
            </div>
            <Link href="/search" className="inline-flex items-center gap-1.5 font-medium underline underline-offset-4">
              Browse all <ArrowRight className="size-4" />
            </Link>
          </div>
          {leagues.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {leagues.map((l) => (
                <LeagueTile key={l.id} league={l} />
              ))}
            </div>
          ) : (
            <p className="text-steel">No leagues yet.</p>
          )}
        </section>

        {/* ───────── Featured league ───────── */}
        {featured && <Featured f={featured} />}

        {/* ───────── Players to watch ───────── */}
        {scorers.length > 0 && (
          <section>
            <div className="mb-8">
              <p className="text-sm font-medium uppercase tracking-[0.14em] text-steel">Across every league</p>
              <h2 className="display mt-2 text-4xl md:text-6xl">Golden boot race</h2>
            </div>
            <div className="no-scrollbar -mx-5 flex snap-x gap-3 overflow-x-auto px-5 md:-mx-12 md:px-12 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0">
              {scorers.map((s) => (
                <Link key={s.player.id} href={`/${s.league.slug}/stats?stat=goals`} className="group relative block w-[72%] shrink-0 snap-start overflow-hidden bg-mist sm:w-[45%] lg:w-auto">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    {mediaUrl(s.player.photoAssetId) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={mediaUrl(s.player.photoAssetId)!} alt={s.player.name} className="size-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <div className="grid size-full place-items-center">
                        <PlayerPhoto player={s.player} team={s.team} size={120} badge={false} />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/10 to-transparent" />
                    <span className="absolute left-3 top-3 grid size-9 place-items-center rounded-full bg-paper font-display text-lg">{s.rank}</span>
                    <LeagueMark league={s.league} className="absolute right-3 top-3 size-10 drop-shadow" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-paper">
                      <div className="min-w-0">
                        <p className="truncate text-lg font-medium leading-tight">{s.player.name}</p>
                        <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-paper/70">
                          <TeamCrest team={s.team} size={16} /> {s.team.name}
                        </p>
                      </div>
                      <p className="text-right">
                        <span className="block font-display text-5xl leading-none tabular">{s.value}</span>
                        <span className="text-xs uppercase tracking-[0.12em] text-paper/60">Goals</span>
                      </p>
                    </div>
                  </div>
                  <div className="h-1" style={{ background: s.team.color }} />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ───────── Run your league ───────── */}
        <section className="relative isolate overflow-hidden bg-obsidian px-6 py-14 text-paper md:px-14 md:py-20">
          <PitchLines className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-paper/[0.06]" />
          <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.14em] text-paper/60">For organizers</p>
              <h2 className="display mt-3 text-5xl md:text-7xl">Run your league on PitchOS</h2>
              <p className="mt-5 max-w-md text-paper/70">Your league gets its own home on the web, with your crest, your colors and your address. Fans follow along for free.</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/signup" className="btn-inverse">Get started</Link>
                <Link href="/login" className="btn border border-paper/40 text-paper hover:border-paper">Manager sign in</Link>
              </div>
            </div>
            <ol className="grid gap-px bg-paper/15 sm:grid-cols-3">
              {[
                [CalendarCheck, "Schedule in one click", "Round-robin fixtures for the whole table, home and away, with fields and kick-off times."],
                [Smartphone, "Score from the sideline", "Big buttons for live scores, goals, assists and cards. Tables and stats update for everyone instantly."],
                [Palette, "Your brand, your page", "Your logo, banner, colors and address. Every season kept for history."],
              ].map(([Icon, h, b], i) => {
                const I = Icon as typeof CalendarCheck;
                return (
                  <li key={h as string} className="bg-obsidian p-6">
                    <span className="font-display text-sm text-paper/50">0{i + 1}</span>
                    <I className="mt-6 size-7" strokeWidth={1.5} />
                    <p className="mt-4 text-lg font-medium">{h as string}</p>
                    <p className="mt-2 text-sm leading-relaxed text-paper/65">{b as string}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      </main>
    </>
  );
}

function Featured({ f }: { f: NonNullable<Awaited<ReturnType<typeof platformData>>["featured"]> }) {
  const { league, meta, season, data } = f;
  const comp = meta.competitions.find((c) => c.seasonId === season.id);
  const divs = comp ? meta.divisions.filter((d) => d.competitionId === comp.id) : [];
  const table = comp ? divisionTables(scopeToCompetition(data, comp.id), divs, comp)[0] : undefined;
  const top = leaders(playerLines(data), "goals")[0];
  return (
    <section className="grid overflow-hidden border border-concrete lg:grid-cols-[1.1fr_1fr]">
      <div className="relative isolate grid place-items-center overflow-hidden bg-mist p-10 md:p-14">
        <div className="absolute inset-0 -z-10 opacity-30" style={{ background: `radial-gradient(circle at 50% 50%, ${league.color}, transparent 60%)` }} />
        <div className="text-center">
          <p className="text-sm font-medium uppercase tracking-[0.14em] text-steel">Featured league</p>
          <LeagueMark league={league} className="mx-auto mt-6 size-44 drop-shadow-[0_18px_36px_rgba(0,0,0,0.25)] md:size-56" />
          <h2 className="display mt-6 text-4xl md:text-5xl">{league.name}</h2>
          {league.description && <p className="mx-auto mt-3 max-w-md text-steel">{league.description}</p>}
          <Link href={`/${league.slug}`} className="btn-primary mt-7">
            Open league <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
      <div className="space-y-8 p-6 md:p-10">
        {table && (
          <div>
            <p className="mb-3 flex items-baseline justify-between text-sm">
              <span className="font-medium">{divs.length > 1 && table.division ? table.division.name : "Table"} · {season.name}</span>
              <Link href={`/${league.slug}/table`} className="text-steel underline underline-offset-4 hover:text-obsidian">Full table</Link>
            </p>
            <ol className="border-t border-obsidian">
              {table.rows.slice(0, 5).map((r, i) => (
                <li key={r.team.id} className="flex items-center gap-3 border-b border-concrete py-2.5">
                  <span className="w-5 text-sm text-steel tabular">{i + 1}</span>
                  <TeamCrest team={r.team} size={24} />
                  <span className="flex-1 truncate font-medium">{r.team.name}</span>
                  <span className="w-8 text-right text-sm text-steel tabular">{r.played}</span>
                  <span className="w-10 text-right font-display text-xl tabular">{r.points}</span>
                </li>
              ))}
            </ol>
          </div>
        )}
        {top && (
          <Link href={`/${league.slug}/stats`} className="flex items-center gap-4 bg-obsidian p-4 text-paper">
            <PlayerPhoto player={top.player} team={top.team} size={64} />
            <span className="min-w-0 flex-1">
              <span className="block text-xs uppercase tracking-[0.14em] text-paper/60">Top scorer</span>
              <span className="block truncate text-lg font-medium">{top.player.name}</span>
              <span className="block truncate text-sm text-paper/70">{top.team.name}</span>
            </span>
            <span className="font-display text-5xl tabular">{top.value}</span>
          </Link>
        )}
      </div>
    </section>
  );
}
