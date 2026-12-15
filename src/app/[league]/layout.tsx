import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LeagueTabs } from "@/components/LeagueTabs";
import { PitchLines } from "@/components/Logo";
import { loadLeagueMeta, leagueStaticParams } from "@/lib/league";
import { currentSeason, getLeagueMeta } from "@/lib/data";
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
  const banner = mediaUrl(league.bannerAssetId);
  const logo = mediaUrl(league.logoAssetId);
  return (
    <>
      <section className="relative overflow-hidden bg-obsidian text-paper">
        {banner ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={banner} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/70 to-obsidian/30" />
          </>
        ) : (
          <PitchLines className="pointer-events-none absolute inset-0 h-full w-full text-paper/[0.07]" />
        )}
        <div className="relative mx-auto flex min-h-[300px] max-w-[1440px] flex-col justify-end px-5 pb-10 pt-16 md:min-h-[420px] md:px-12 md:pb-14">
          <div className="flex items-end gap-4 md:gap-6">
            {logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt={`${league.name} logo`} className="size-16 shrink-0 bg-paper object-contain p-1.5 md:size-24 md:p-2" />
            )}
            <div className="min-w-0">
              {season && <p className="text-base font-medium text-paper/70">Season {season.name}</p>}
              <h1 className="display mt-2 text-[40px] sm:text-6xl md:text-[76px]">{league.name}</h1>
            </div>
          </div>
          {league.description && <p className="mt-4 max-w-xl text-base text-paper/75 md:text-lg">{league.description}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-paper/70">
            {(league.city || league.location) && <span>{[league.location, league.city].filter(Boolean).join(", ")}</span>}
            <Suspense fallback={null}>
              <FollowButton kind="league" targetId={league.id} inverse />
            </Suspense>
          </div>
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
