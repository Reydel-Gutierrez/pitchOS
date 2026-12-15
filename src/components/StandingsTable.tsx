import Link from "next/link";
import { clsx } from "clsx";
import type { StandingRow } from "@/lib/standings";
import { TeamCrest } from "./TeamCrest";
import { FormBadges } from "./FormBadges";

type Props = { rows: StandingRow[]; leagueSlug: string; seasonQuery?: string; compact?: boolean; promotion?: number; highlightTeamId?: string | null };

export function StandingsTable({ rows, leagueSlug, seasonQuery, compact = false, promotion = 4, highlightTeamId }: Props) {
  return (
    <table className="w-full text-[15px]">
      <thead>
        <tr className="border-b border-obsidian text-left text-xs font-medium text-steel">
          <th className="w-9 py-3 font-medium">#</th>
          <th className="py-3 font-medium">Team</th>
          <th className="w-9 py-3 text-center font-medium">P</th>
          {!compact && <th className="hidden w-9 py-3 text-center font-medium sm:table-cell">W</th>}
          {!compact && <th className="hidden w-9 py-3 text-center font-medium sm:table-cell">D</th>}
          {!compact && <th className="hidden w-9 py-3 text-center font-medium sm:table-cell">L</th>}
          {!compact && <th className="hidden w-16 py-3 text-center font-medium md:table-cell">Goals</th>}
          <th className="w-11 py-3 text-center font-medium">GD</th>
          <th className="w-11 py-3 text-right font-medium text-obsidian">Pts</th>
          {!compact && <th className="hidden w-36 py-3 pl-6 font-medium lg:table-cell">Last 5</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr
            key={r.team.id}
            className={clsx(
              "border-b border-concrete transition hover:bg-mist",
              promotion > 0 && r.position === promotion && r.position < rows.length && "border-b-obsidian",
              highlightTeamId === r.team.id && "bg-mist",
            )}
          >
            <td className="tabular py-3 font-medium">{r.position}</td>
            <td className="py-3">
              <Link href={`/${leagueSlug}/teams/${r.team.slug}${seasonQuery ? `?season=${seasonQuery}` : ""}`} className="flex min-w-0 items-center gap-3">
                <TeamCrest team={r.team} size={24} />
                <span className="truncate font-medium">{r.team.name}</span>
              </Link>
            </td>
            <td className="tabular py-3 text-center text-steel">{r.played}</td>
            {!compact && <td className="tabular hidden py-3 text-center text-steel sm:table-cell">{r.won}</td>}
            {!compact && <td className="tabular hidden py-3 text-center text-steel sm:table-cell">{r.drawn}</td>}
            {!compact && <td className="tabular hidden py-3 text-center text-steel sm:table-cell">{r.lost}</td>}
            {!compact && (
              <td className="tabular hidden py-3 text-center text-steel md:table-cell">
                {r.goalsFor}:{r.goalsAgainst}
              </td>
            )}
            <td className="tabular py-3 text-center text-steel">{r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}</td>
            <td className="tabular py-3 text-right font-display text-lg font-medium">{r.points}</td>
            {!compact && (
              <td className="hidden py-3 pl-6 lg:table-cell">
                <FormBadges form={r.form} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
