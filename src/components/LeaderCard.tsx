import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { PlayerLine } from "@/lib/stats";
import { mediaUrl } from "@/lib/media";
import { PlayerPhoto } from "./PlayerPhoto";
import { TeamCrest } from "./TeamCrest";

type Row = PlayerLine & { rank: number; value: number };

/**
 * Stat leader card, modeled on how FotMob, the Premier League and ESPN present leaders:
 * the No. 1 gets a large photo and a big number, the chasing pack follows as a compact ranked list.
 */
export function LeaderCard({ title, rows, href, teamHref, limit = 5 }: { title: string; rows: Row[]; href?: string; teamHref: (slug: string) => string; limit?: number }) {
  const [top, ...rest] = rows.slice(0, limit);
  return (
    <section className="flex min-w-0 flex-col bg-mist">
      <header className="flex items-center justify-between px-5 pt-5">
        <h3 className="text-lg font-medium">{title}</h3>
        {href && rows.length > 0 && (
          <Link href={href} className="inline-flex items-center gap-0.5 text-sm font-medium text-steel hover:text-obsidian">
            All <ChevronRight className="size-4" />
          </Link>
        )}
      </header>
      {top ? (
        <>
          <div className="relative mx-5 mt-4 flex items-end gap-3 sm:gap-4 overflow-hidden bg-obsidian p-4 text-paper">
            <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: top.team.color }} />
            <div className="relative shrink-0">
              {mediaUrl(top.player.photoAssetId) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={mediaUrl(top.player.photoAssetId)!} alt={top.player.name} className="size-16 object-cover min-[400px]:size-20 sm:size-24 md:size-28" />
              ) : (
                <span className="block size-16 min-[400px]:size-20 sm:size-24 [&>*]:!size-full"><PlayerPhoto player={top.player} team={top.team} size={96} badge={false} /></span>
              )}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <p className="text-xs uppercase tracking-[0.14em] text-paper/60">No. 1</p>
              <p className="mt-1 text-lg font-medium leading-tight">{top.player.name}</p>
              <Link href={teamHref(top.team.slug)} className="mt-1 flex items-center gap-1.5 text-sm text-paper/70 hover:text-paper">
                <TeamCrest team={top.team} size={16} />
                <span className="min-w-0 leading-tight">{top.team.name}</span>
              </Link>
            </div>
            <span className="shrink-0 font-display text-4xl leading-none tabular min-[400px]:text-5xl sm:text-6xl">{top.value}</span>
          </div>
          <ol className="px-5 pb-3 pt-2">
            {rest.map((r) => (
              <li key={r.player.id} className="flex items-center gap-3 border-b border-concrete py-2.5 last:border-0">
                <span className="w-4 text-sm text-steel tabular">{r.rank}</span>
                <PlayerPhoto player={r.player} team={r.team} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium leading-tight">{r.player.name}</span>
                  <span className="block text-sm leading-tight text-steel">{r.team.name}</span>
                </span>
                <span className="font-display text-2xl tabular">{r.value}</span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <p className="px-5 pb-6 pt-3 text-steel">Nothing recorded yet.</p>
      )}
    </section>
  );
}
