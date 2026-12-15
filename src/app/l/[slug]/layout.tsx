import { Suspense } from "react";
import { LeagueTabs } from "@/components/LeagueTabs";
import { PitchLines } from "@/components/Logo";
import { loadLeague, leagueStaticParams } from "@/lib/league";

export const generateStaticParams = leagueStaticParams;

export default function LeagueLayout({ children, params }: LayoutProps<"/l/[slug]">) {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <LeagueShell params={params}>{children}</LeagueShell>
    </Suspense>
  );
}

async function LeagueShell({ params, children }: { params: Promise<{ slug: string }>; children: React.ReactNode }) {
  const { league, teams, matches } = await loadLeague(params);
  const played = matches.filter((m) => m.status === "finished").length;
  return (
    <>
      <section className="relative overflow-hidden bg-obsidian text-paper">
        <PitchLines className="pointer-events-none absolute inset-0 h-full w-full text-paper/[0.07]" />
        <div className="relative mx-auto flex min-h-[300px] max-w-[1440px] flex-col justify-end px-5 pb-10 pt-16 md:min-h-[420px] md:px-12 md:pb-14">
          <p className="text-base font-medium text-paper/70">Season {league.season}</p>
          <h1 className="display mt-3 text-[44px] sm:text-6xl md:text-[76px]">{league.name}</h1>
          <p className="mt-4 max-w-xl text-base text-paper/70 md:text-lg">
            {league.description ?? `${teams.length} teams`}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-2 text-sm text-paper/70">
            {league.location && <span>{league.location}</span>}
            <span>{teams.length} teams</span>
            <span className="tabular">
              {played} of {matches.length} matches played
            </span>
          </div>
        </div>
      </section>
      <LeagueTabs slug={league.slug} />
      <main className="mx-auto max-w-[1440px] px-5 py-10 md:px-12 md:py-12">{children}</main>
    </>
  );
}

function HeroSkeleton() {
  return <div className="min-h-[300px] animate-pulse bg-obsidian md:min-h-[420px]" />;
}
