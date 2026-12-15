import type { SeasonData } from "./data";
import type { Division, Match, Player, Team } from "@/db/schema";
import { computeStandings, type StandingRow } from "./standings";

export type ScorerRow = { player: Player; team: Team; goals: number; penalties: number };
export type CardRow = { player: Player; team: Team; yellow: number; red: number };

export function teamMap(b: Pick<SeasonData, "teams">) {
  return new Map(b.teams.map((t) => [t.id, t]));
}

export function topScorers(b: SeasonData): ScorerRow[] {
  const tm = teamMap(b);
  const pm = new Map(b.players.map((p) => [p.id, p]));
  const rows = new Map<string, ScorerRow>();
  for (const e of b.events) {
    if ((e.type !== "goal" && e.type !== "penalty") || !e.playerId) continue;
    const player = pm.get(e.playerId);
    const team = player && tm.get(player.teamId);
    if (!player || !team) continue;
    const r = rows.get(player.id) ?? { player, team, goals: 0, penalties: 0 };
    r.goals++;
    if (e.type === "penalty") r.penalties++;
    rows.set(player.id, r);
  }
  return [...rows.values()].sort((a, b) => b.goals - a.goals || a.penalties - b.penalties || a.player.name.localeCompare(b.player.name));
}

export function discipline(b: SeasonData): CardRow[] {
  const tm = teamMap(b);
  const pm = new Map(b.players.map((p) => [p.id, p]));
  const rows = new Map<string, CardRow>();
  for (const e of b.events) {
    if ((e.type !== "yellow" && e.type !== "red") || !e.playerId) continue;
    const player = pm.get(e.playerId);
    const team = player && tm.get(player.teamId);
    if (!player || !team) continue;
    const r = rows.get(player.id) ?? { player, team, yellow: 0, red: 0 };
    if (e.type === "yellow") r.yellow++;
    else r.red++;
    rows.set(player.id, r);
  }
  return [...rows.values()].sort((a, b) => b.red * 3 + b.yellow - (a.red * 3 + a.yellow));
}

export function splitMatches(ms: Match[]) {
  const live = ms.filter((m) => m.status === "live");
  const results = ms.filter((m) => m.status === "finished").sort((a, b) => (b.kickoff?.getTime() ?? 0) - (a.kickoff?.getTime() ?? 0));
  const upcoming = ms
    .filter((m) => m.status === "scheduled" || m.status === "postponed")
    .sort((a, b) => (a.kickoff?.getTime() ?? Infinity) - (b.kickoff?.getTime() ?? Infinity));
  return { live, results, upcoming };
}

export type DivisionTable = { division: Division | null; rows: StandingRow[] };

/** One standings table per division of the competition (or one table if there are no divisions). */
export function divisionTables(
  b: SeasonData,
  divisions: Division[],
  rules: { pointsWin: number; pointsDraw: number },
): DivisionTable[] {
  const tm = teamMap(b);
  if (!divisions.length) return [{ division: null, rows: computeStandings(b.teams, b.matches, rules) }];
  return divisions.map((d) => {
    const teams = b.entries.filter((e) => e.divisionId === d.id).map((e) => tm.get(e.teamId)).filter((t): t is Team => !!t);
    return { division: d, rows: computeStandings(teams, b.matches.filter((m) => m.divisionId === d.id), rules) };
  });
}

/** The table row for a team, wherever it plays this season. */
export function teamRow(tables: DivisionTable[], teamId: string) {
  for (const t of tables) {
    const row = t.rows.find((r) => r.team.id === teamId);
    if (row) return { ...t, row };
  }
  return null;
}
