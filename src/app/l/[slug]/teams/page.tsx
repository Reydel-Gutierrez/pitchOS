import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { loadLeague } from "@/lib/league";
import { computeStandings } from "@/lib/standings";
import { TeamCrest } from "@/components/TeamCrest";
import { PageSkeleton } from "@/components/Skeleton";
import { EmptyState } from "@/components/SectionTitle";

export const metadata: Metadata = { title: "Teams" };

export default function TeamsPage({ params }: PageProps<"/l/[slug]/teams">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Teams params={params} />
    </Suspense>
  );
}

async function Teams({ params }: { params: Promise<{ slug: string }> }) {
  const b = await loadLeague(params);
  if (!b.teams.length) return <EmptyState title="No teams yet" />;
  const table = computeStandings(b.teams, b.matches, b.league);
  const pos = new Map(table.map((r) => [r.team.id, r]));
  return (
    <div>
      <h2 className="mb-6 text-2xl font-medium tracking-tight">Teams</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {b.teams.map((t) => {
          const r = pos.get(t.id);
          return (
            <Link key={t.id} href={`/l/${b.league.slug}/teams/${t.slug}`} className="group block">
              <div
                className="relative grid aspect-square place-items-center overflow-hidden"
                style={{ background: t.color }}
              >
                <div
                  className="absolute -bottom-1/4 -right-1/4 size-3/4 rotate-12 opacity-25 transition duration-500 group-hover:scale-110"
                  style={{ background: t.color2 }}
                />
                <TeamCrest team={t} size={96} className="relative transition duration-500 group-hover:scale-105" />
              </div>
              <div className="pt-3">
                <p className="font-medium">{t.name}</p>
                <p className="text-sm text-steel">
                  {r ? `${ordinal(r.position)} · ${r.points} pts` : "No games yet"}
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
