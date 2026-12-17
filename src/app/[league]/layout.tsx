import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LeagueTabs } from "@/components/LeagueTabs";
import { CREATOR, LogoMark, PitchLines } from "@/components/Logo";
import { UserMenu } from "@/components/UserMenu";
import { loadLeagueMeta, leagueStaticParams } from "@/lib/league";
import { currentSeason, getLeagueMeta, getSeasonData } from "@/lib/data";
import { LeagueMark } from "@/components/LeagueMark";
import { HeroSwitch } from "@/components/HeroSwitch";
import { mediaUrl } from "@/lib/media";
import { FollowButton } from "@/components/FollowButton";
import { ScoreTicker, type Tick } from "@/components/ScoreTicker";
import { splitMatches } from "@/lib/stats";

export const generateStaticParams = leagueStaticParams;

export async function generateMetadata({
  params,
}: LayoutProps<"/[league]">): Promise<Metadata> {
  const { league } = await params;
  const meta = await getLeagueMeta(league);
  if (!meta) return {};
  return {
    title: { default: meta.league.name, template: `%s · ${meta.league.name}` },
    description:
      meta.league.description ??
      `${meta.league.name} on REYS: fixtures, results, standings and stats.`,
    openGraph: meta.league.bannerAssetId
      ? { images: [mediaUrl(meta.league.bannerAssetId)!] }
      : undefined,
    icons: meta.league.logoAssetId
      ? { icon: mediaUrl(meta.league.logoAssetId)! }
      : undefined,
  };
}

export default function LeagueLayout({
  children,
  params,
}: LayoutProps<"/[league]">) {
  return (
    <Suspense
      fallback={
        <>
          <div className="h-16 border-b border-concrete" />
          <div className="min-h-[300px] animate-pulse bg-obsidian md:min-h-[420px]" />
        </>
      }
    >
      <LeagueShell params={params}>{children}</LeagueShell>
    </Suspense>
  );
}

async function LeagueShell({
  params,
  children,
}: {
  params: Promise<{ league: string }>;
  children: React.ReactNode;
}) {
  const { league, seasons } = await loadLeagueMeta(params);
  const season = currentSeason(seasons);
  const data = season ? await getSeasonData(league.id, season.id) : null;
  const banner = mediaUrl(league.bannerAssetId);
  const played = data?.matches.filter((m) => m.status === "finished") ?? [];
  const live = data?.matches.filter((m) => m.status === "live").length ?? 0;
  const goals = [
    ...played,
    ...(data?.matches.filter((m) => m.status === "live") ?? []),
  ].reduce((n, m) => n + (m.homeScore ?? 0) + (m.awayScore ?? 0), 0);
  // This league's own scores only: live, the latest results, then the next fixtures.
  const tm = new Map(data?.teams.map((t) => [t.id, t]) ?? []);
  const split = data ? splitMatches(data.matches) : null;
  const ticks: Tick[] = split
    ? [...split.live, ...split.results.slice(0, 10), ...split.upcoming.slice(0, 5)]
        .filter((m) => tm.has(m.homeTeamId) && tm.has(m.awayTeamId))
        .map((m) => ({ match: m, home: tm.get(m.homeTeamId)!, away: tm.get(m.awayTeamId)!, leagueSlug: league.slug }))
    : [];
  const stats = [
    { label: "Teams", value: data?.entries.length ?? 0 },
    { label: "Played", value: played.length },
    { label: "Goals", value: goals },
    {
      label: seasons.length === 1 ? "Season" : "Seasons",
      value: seasons.length,
    },
  ];
  return (
    <>
      {/* The league's own top bar: its crest and name lead, REYS steps back. */}
      <header className="sticky top-0 z-40 border-b border-concrete bg-paper/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-6 px-5 md:px-12">
          <Link
            href={`/${league.slug}`}
            className="flex min-w-0 items-center gap-3"
            aria-label={`${league.name} home`}
          >
            <LeagueMark league={league} className="size-9" />
            <span className="line-clamp-2 font-display text-[15px] font-medium uppercase leading-tight tracking-tight sm:text-lg md:text-xl">
              {league.name}
            </span>
          </Link>
          <div className="ml-auto flex h-full items-center gap-6">
            <Suspense fallback={null}>
              <LeagueTabs slug={league.slug} accent={league.color} />
            </Suspense>
            <Suspense fallback={<div className="h-9 w-16" />}>
              <UserMenu />
            </Suspense>
          </div>
        </div>
      </header>
      <Suspense fallback={null}>
        <LeagueTabs slug={league.slug} mode="bottom" />
      </Suspense>
      <HeroSwitch
        slug={league.slug}
        full={
          <>
            <section className="relative isolate overflow-hidden bg-obsidian text-paper">
              {banner ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={banner}
                    alt=""
                    className="absolute inset-0 -z-10 h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-obsidian via-obsidian/75 to-obsidian/35" />
                </>
              ) : (
                <>
                  {/* The league's own color, as stadium light from below. */}
                  <div
                    className="absolute inset-0 -z-10 opacity-60"
                    style={{
                      background: `radial-gradient(ellipse 70% 90% at 18% 110%, ${league.color}, transparent 70%), radial-gradient(ellipse 50% 70% at 95% -10%, ${league.color}55, transparent 70%)`,
                    }}
                  />
                  <PitchLines className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-paper/[0.07]" />
                </>
              )}
              <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 pb-8 pt-8 md:px-12 md:pb-12 md:pt-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
                <div className="min-w-0">
                  {/* Phone and tablet: crest beside the season line, then the name. */}
                  <div className="flex items-center gap-4 lg:block">
                    <LeagueMark
                      league={league}
                      className="size-24 shrink-0 drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)] sm:size-28 lg:hidden"
                    />
                    <div className="flex flex-col items-start gap-2 text-sm font-medium text-paper/70 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 md:text-base">
                      {season && <span>Season {season.name}</span>}
                      {live > 0 && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-live px-2.5 py-0.5 text-xs font-medium text-paper">
                          <span className="size-1.5 rounded-full bg-paper animate-pulse-live" />{" "}
                          {live} live now
                        </span>
                      )}
                    </div>
                  </div>
                  <h1 className="display mt-5 text-[44px] leading-[0.92] sm:text-7xl md:text-[88px] lg:mt-3 xl:text-[104px]">
                    {league.name}
                  </h1>
                {league.description && (
                  <p className="mt-6 max-w-xl text-base text-paper/75 md:text-lg">
                    {league.description}
                  </p>
                )}
                <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-paper/70">
                  {(league.city || league.location) && (
                    <span>
                      {[league.location, league.city]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  )}
                  <Suspense fallback={null}>
                    <FollowButton kind="league" targetId={league.id} inverse />
                  </Suspense>
                </div>
                <dl className="mt-10 grid grid-cols-4 border-t border-paper/15 pt-5 md:mt-14 md:max-w-2xl">
                  {stats.map((s) => (
                    <div key={s.label} className="min-w-0">
                      <dd className="font-display text-3xl tabular md:text-5xl">
                        {s.value}
                      </dd>
                      <dt className="mt-1 text-xs uppercase tracking-[0.12em] text-paper/55 md:text-sm">
                        {s.label}
                      </dt>
                    </div>
                  ))}
                </dl>
                </div>
                {/* Desktop: the crest, big, as the hero's second column. */}
                <div className="relative hidden lg:grid lg:place-items-center">
                  <div
                    className="absolute inset-0 -z-10 scale-125 rounded-full opacity-50 blur-3xl"
                    style={{ background: `radial-gradient(circle, ${league.color}, transparent 65%)` }}
                  />
                  <LeagueMark
                    league={league}
                    className="size-[300px] drop-shadow-[0_20px_50px_rgba(0,0,0,0.55)] xl:size-[360px]"
                  />
                </div>
              </div>
            </section>
          </>
        }
        compact={
          <>
            <section className="relative isolate overflow-hidden bg-obsidian text-paper">
              <div
                className="absolute inset-0 -z-10 opacity-60"
                style={{
                  background: `radial-gradient(ellipse 60% 140% at 0% 100%, ${league.color}, transparent 70%)`,
                }}
              />
              <div className="mx-auto flex max-w-[1440px] items-center gap-4 px-5 py-6 md:gap-6 md:px-12 md:py-8">
                <Link href={`/${league.slug}`} className="shrink-0">
                  <LeagueMark
                    league={league}
                    className="size-14 drop-shadow-[0_8px_20px_rgba(0,0,0,0.45)] md:size-20"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-paper/65">
                    {season && <span>Season {season.name}</span>}
                    {live > 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-live px-2 py-0.5 text-xs font-medium text-paper">
                        <span className="size-1.5 rounded-full bg-paper animate-pulse-live" />{" "}
                        {live} live
                      </span>
                    )}
                  </div>
                  <p className="display mt-1 line-clamp-2 text-xl leading-tight sm:text-2xl md:text-4xl">
                    {league.name}
                  </p>
                </div>
                <div className="hidden sm:block">
                  <Suspense fallback={null}>
                    <FollowButton kind="league" targetId={league.id} inverse />
                  </Suspense>
                </div>
              </div>
            </section>
          </>
        }
      />
      {/* The league's color: one thin rule, never on controls */}
      <div className="h-1" style={{ background: league.color }} />
      <ScoreTicker ticks={ticks} tz={league.timezone} label={`${league.name} scores`} />
      <main className="mx-auto max-w-[1440px] px-5 py-10 md:px-12 md:py-12">
        {children}
      </main>
      <footer className="mt-16 bg-obsidian text-paper">
        <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-12 md:px-12 md:pb-12">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <Link href={`/${league.slug}`} className="flex items-center gap-4">
              <LeagueMark league={league} className="size-14" />
              <span>
                <span className="display block text-2xl">{league.name}</span>
                {(league.city || league.location) && (
                  <span className="text-sm text-paper/60">
                    {[league.location, league.city].filter(Boolean).join(", ")}
                  </span>
                )}
              </span>
            </Link>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-paper/70">
              {[
                ["", "Overview"],
                ["matches", "Matches"],
                ["table", "Table"],
                ["stats", "Stats"],
                ["teams", "Teams"],
              ].map(([p, l]) => (
                <Link
                  key={l}
                  href={`/${league.slug}${p ? `/${p}` : ""}`}
                  className="hover:text-paper"
                >
                  {l}
                </Link>
              ))}
            </nav>
          </div>
          <div className="mt-10 flex flex-col gap-2 border-t border-paper/15 pt-6 text-xs text-paper/50 sm:flex-row sm:justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 hover:text-paper"
            >
              Powered by
              <LogoMark mono className="size-4 text-paper/80" />
              <span className="font-display text-sm font-medium tracking-[0.06em] text-paper/80">
                REYS
              </span>
            </Link>
            <span>Created by {CREATOR}. © 2026</span>
          </div>
        </div>
      </footer>
    </>
  );
}
