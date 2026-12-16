import Link from "next/link";
import { clsx } from "clsx";
import { ChevronDown, ChevronUp } from "lucide-react";
import type { StandingRow } from "@/lib/standings";
import { TeamCrest } from "./TeamCrest";
import { FormBadges } from "./FormBadges";

type Props = {
  rows: StandingRow[];
  leagueSlug: string;
  seasonQuery?: string;
  compact?: boolean;
  promotion?: number;
  highlightTeamId?: string | null;
  /** Position change since the previous matchday, by team id (positive = moved up). */
  movement?: Map<string, number>;
};

export function StandingsTable({ rows, leagueSlug, seasonQuery, compact = false, promotion = 4, highlightTeamId, movement }: Props) {
  const crest = compact ? 24 : 30;
  return (
    <table className="w-full text-[15px]">
      <thead>
        <tr className="border-b border-obsidian text-left text-xs font-medium text-steel">
          <th className={clsx("py-3 font-medium", compact ? "w-9" : "w-12 pl-3 sm:w-14")}>#</th>
          <th className="py-3 font-medium">Team</th>
          <th className="w-9 py-3 text-center font-medium">P</th>
          {!compact && <th className="hidden w-9 py-3 text-center font-medium sm:table-cell">W</th>}
          {!compact && <th className="hidden w-9 py-3 text-center font-medium sm:table-cell">D</th>}
          {!compact && <th className="hidden w-9 py-3 text-center font-medium sm:table-cell">L</th>}
          {!compact && <th className="hidden w-16 py-3 text-center font-medium md:table-cell">Goals</th>}
          <th className="w-11 py-3 text-center font-medium">GD</th>
          <th className={clsx("py-3 text-right font-medium text-obsidian", compact ? "w-11" : "w-14 pr-3")}>Pts</th>
          {!compact && <th className="hidden w-40 py-3 pl-6 font-medium lg:table-cell">Last 5</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const inZone = promotion > 0 && r.position <= promotion;
          const move = movement?.get(r.team.id) ?? 0;
          return (
            <tr
              key={r.team.id}
              className={clsx(
                "border-b border-concrete transition hover:bg-mist",
                promotion > 0 && r.position === promotion && r.position < rows.length && "border-b-obsidian",
                highlightTeamId === r.team.id && "bg-mist",
              )}
            >
              <td className={clsx("relative py-3 font-medium tabular", !compact && "pl-3")}>
                {!compact && inZone && <span className="absolute inset-y-1.5 left-0 w-[3px]" style={{ background: r.position === 1 ? r.team.color : "#111" }} aria-hidden />}
                <span className="inline-flex items-center gap-1">
                  {r.position}
                  {!compact && movement && (
                    <span className="w-3" title={move ? `${move > 0 ? "Up" : "Down"} ${Math.abs(move)} since last matchday` : "No change"}>
                      {move > 0 ? <ChevronUp className="size-3.5 text-win" strokeWidth={3} /> : move < 0 ? <ChevronDown className="size-3.5 text-live" strokeWidth={3} /> : <span className="block h-0.5 w-2 bg-concrete" />}
                    </span>
                  )}
                </span>
              </td>
              <td className={compact ? "py-3" : "py-3.5"}>
                <Link href={`/${leagueSlug}/teams/${r.team.slug}${seasonQuery ? `?season=${seasonQuery}` : ""}`} className="flex min-w-0 items-center gap-2 sm:gap-3">
                  <TeamCrest team={r.team} size={crest} className={compact ? undefined : "size-6 sm:size-[30px]"} />
                  <span className="font-medium leading-tight">{r.team.name}</span>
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
              <td className={clsx("tabular py-3 text-right font-display text-lg font-medium", !compact && "pr-3")}>{r.points}</td>
              {!compact && (
                <td className="hidden py-3 pl-6 lg:table-cell">
                  <FormBadges form={r.form} />
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
