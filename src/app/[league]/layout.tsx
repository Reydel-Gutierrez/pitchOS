import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LeagueTabs } from "@/components/LeagueTabs";
import { PitchLines } from "@/components/Logo";
import { loadLeagueMeta, leagueStaticParams } from "@/lib/league";
import { currentSeason, getLeagueMeta, getSeasonData } from "@/lib/data";
import { LeagueMark } from "@/components/LeagueMark";
import { mediaUrl } from "@/lib/media";
import { FollowButton } from "@/components/FollowButton";

export const generateStaticParams = leagueStaticParams;

export async function generateMetadata({ params }: LayoutProps<"/[league]">): Promise<Metadata> {
  const { league } = await params;
  const meta = await getLeagueMeta(league);
  if (!meta) return {};
  return {
    title: { default: meta.league.name, template: `%s · ${meta.league.name}` },
    description: meta.league.description ?? `${meta.league.name} on PitchOS: fixtures, results, standings and stats.`,
    openGraph: meta.league.bannerAssetId ? { images: [mediaUrl(meta.league.bannerAssetId)!] } : undefined,
    icons: meta.league.logoAssetId ? { icon: mediaUrl(meta.league.logoAssetId)! } : undefined,
  };
}

export default function LeagueLayout({ children, params }: LayoutProps<"/[league]">) {
  return (
    <Suspense fallback={<div className="min-h-[300px] animate-pulse bg-obsidian md:min-h-[420px]" />}>
      <LeagueShell params={params}>{children}</LeagueShell>
    </Suspense>
  );
}

async function LeagueShell({ params, children }: { params: Promise<{ league: string }>; children: React.ReactNode }) {
  const { league, seasons } = await loadLeagueMeta(params);
  const season = currentSeason(seasons);
  const data = season ? await getSeasonData(league.id, season.id) : null;
  const banner = mediaUrl(league.bannerAssetId);
  const played = data?.matches.filter((m) => m.status === "finished") ?? [];
  const live = data?.matches.filter((m) => m.status === "live").length ?? 0;
  const goals = [...played, ...(data?.matches.filter((m) => m.status === "live") ?? [])].reduce((n, m) => n + (m.homeScore ?? 0) + (m.awayScore ?? 0), 0);
  const stats = [
    { label: "Teams", value: data?.entries.length ?? 0 },
    { label: "Played", value: played.length },
    { label: "Goals", value: goals },
    { label: seasons.length === 1 ? "Season" : "Seasons", value: seasons.length },
  ];
  return (
    <>
      <section className="relative isolate overflow-hidden bg-obsidian text-paper">
        {banner ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={banner} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-obsidian via-obsidian/75 to-obsidian/35" />
          </>
        ) : (
          <>
            {/* The league's own color, as stadium light from below. */}
            <div
              className="absolute inset-0 -z-10 opacity-60"
              style={{ background: `radial-gradient(ellipse 70% 90% at 18% 110%, ${league.color}, transparent 70%), radial-gradient(ellipse 50% 70% at 95% -10%, ${league.color}55, transparent 70%)` }}
            />
            <PitchLines className="pointer-events-none absolute inset-0 -z-10 h-full w-full text-paper/[0.07]" />
          </>
        )}
        {/* Oversized crest watermark */}
        <div className="pointer-events-none absolute -right-16 top-1/2 -z-10 hidden -translate-y-1/2 opacity-[0.1] grayscale md:block">
          <LeagueMark league={league} className="size-[560px]" />
        </div>

        <div className="mx-auto max-w-[1440px] px-5 pb-8 pt-8 md:px-12 md:pb-10 md:pt-20">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:gap-10">
            <LeagueMark league={league} className="size-20 drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)] md:size-40" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-paper/70 md:text-base">
                {season && <span>Season {season.name}</span>}
                {live > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-live px-2.5 py-0.5 text-xs font-medium text-paper">
                    <span className="size-1.5 rounded-full bg-paper animate-pulse-live" /> {live} live now
                  </span>
                )}
              </div>
              <h1 className="display mt-2 text-[44px] leading-[0.92] sm:text-7xl md:text-[96px] xl:text-[112px]">{league.name}</h1>
            </div>
          </div>
          {league.description && <p className="mt-6 max-w-xl text-base text-paper/75 md:text-lg">{league.description}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-paper/70">
            {(league.city || league.location) && <span>{[league.location, league.city].filter(Boolean).join(", ")}</span>}
            <Suspense fallback={null}>
              <FollowButton kind="league" targetId={league.id} inverse />
            </Suspense>
          </div>
          <dl className="mt-10 grid grid-cols-4 border-t border-paper/15 pt-5 md:mt-14 md:max-w-2xl">
            {stats.map((s) => (
              <div key={s.label} className="min-w-0">
                <dd className="font-display text-3xl tabular md:text-5xl">{s.value}</dd>
                <dt className="mt-1 text-xs uppercase tracking-[0.12em] text-paper/55 md:text-sm">{s.label}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>
      {/* The league's color: one thin rule, never on controls */}
      <div className="h-1" style={{ background: league.color }} />
      <Suspense fallback={<div className="hidden h-[57px] border-b border-concrete md:block" />}>
        <LeagueTabs slug={league.slug} />
      </Suspense>
      <main className="mx-auto max-w-[1440px] px-5 py-10 md:px-12 md:py-12">{children}</main>
      <div className="mx-auto max-w-[1440px] px-5 md:px-12">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-faint hover:text-steel">
          Powered by <span className="font-display text-sm font-medium text-steel">PitchOS</span>
        </Link>
      </div>
    </>
  );
}
