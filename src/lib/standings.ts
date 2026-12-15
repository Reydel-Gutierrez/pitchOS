import type { Match, Team } from "@/db/schema";

export type FormResult = "W" | "D" | "L";
export type StandingRow = {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  form: FormResult[]; // most recent last
  position: number;
};

export function computeStandings(
  teams: Team[],
  matches: Match[],
  opts: { pointsWin: number; pointsDraw: number },
): StandingRow[] {
  const rows = new Map<string, StandingRow>();
  for (const team of teams) {
    rows.set(team.id, {
      team,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDiff: 0,
      points: 0,
      form: [],
      position: 0,
    });
  }
  const finished = matches
    .filter((m) => m.status === "finished" && m.homeScore != null && m.awayScore != null)
    .sort((a, b) => (a.kickoff?.getTime() ?? 0) - (b.kickoff?.getTime() ?? 0) || a.round - b.round);

  for (const m of finished) {
    const home = rows.get(m.homeTeamId);
    const away = rows.get(m.awayTeamId);
    if (!home || !away) continue;
    const hs = m.homeScore!;
    const as = m.awayScore!;
    home.played++;
    away.played++;
    home.goalsFor += hs;
    home.goalsAgainst += as;
    away.goalsFor += as;
    away.goalsAgainst += hs;
    if (hs > as) {
      home.won++;
      away.lost++;
      home.points += opts.pointsWin;
      home.form.push("W");
      away.form.push("L");
    } else if (hs < as) {
      away.won++;
      home.lost++;
      away.points += opts.pointsWin;
      away.form.push("W");
      home.form.push("L");
    } else {
      home.drawn++;
      away.drawn++;
      home.points += opts.pointsDraw;
      away.points += opts.pointsDraw;
      home.form.push("D");
      away.form.push("D");
    }
  }

  const list = [...rows.values()].map((r) => ({
    ...r,
    goalDiff: r.goalsFor - r.goalsAgainst,
    form: r.form.slice(-5),
  }));
  list.sort(
    (a, b) =>
      b.points - a.points ||
      b.goalDiff - a.goalDiff ||
      b.goalsFor - a.goalsFor ||
      a.team.name.localeCompare(b.team.name),
  );
  list.forEach((r, i) => (r.position = i + 1));
  return list;
}
