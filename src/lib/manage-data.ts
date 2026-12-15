import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db, schema } from "@/db";
import { canManageLeague, requireStaff, type CurrentUser } from "./auth";

const { leagues, leagueManagers, teams, players, matches, matchEvents, news } = schema;

/** Leagues the user can manage (all for admins). Uncached: management views always read fresh data. */
export async function managedLeagues(user: CurrentUser) {
  if (user.role === "admin") return db.select().from(leagues).orderBy(asc(leagues.name));
  const rows = await db
    .select({ league: leagues })
    .from(leagueManagers)
    .innerJoin(leagues, eq(leagues.id, leagueManagers.leagueId))
    .where(eq(leagueManagers.userId, user.id));
  return rows.map((r) => r.league);
}

export async function loadManagedLeague(leagueId: string) {
  const user = await requireStaff();
  const league = await db.query.leagues.findFirst({ where: eq(leagues.id, leagueId) });
  if (!league) notFound();
  if (!(await canManageLeague(user, league.id))) redirect("/manage");
  const ts = await db.select().from(teams).where(eq(teams.leagueId, league.id)).orderBy(asc(teams.name));
  const ms = await db.select().from(matches).where(eq(matches.leagueId, league.id)).orderBy(asc(matches.round), asc(matches.kickoff));
  return { user, league, teams: ts, matches: ms };
}

export async function loadManagedMatch(matchId: string) {
  const user = await requireStaff();
  const match = await db.query.matches.findFirst({ where: eq(matches.id, matchId) });
  if (!match) notFound();
  if (!(await canManageLeague(user, match.leagueId))) redirect("/manage");
  const league = (await db.query.leagues.findFirst({ where: eq(leagues.id, match.leagueId) }))!;
  const ts = await db.select().from(teams).where(inArray(teams.id, [match.homeTeamId, match.awayTeamId]));
  const ps = await db.select().from(players).where(inArray(players.teamId, [match.homeTeamId, match.awayTeamId])).orderBy(asc(players.number));
  const evs = await db.select().from(matchEvents).where(eq(matchEvents.matchId, match.id)).orderBy(asc(matchEvents.minute));
  return {
    user,
    league,
    match,
    home: ts.find((t) => t.id === match.homeTeamId)!,
    away: ts.find((t) => t.id === match.awayTeamId)!,
    players: ps,
    events: evs,
  };
}

export async function loadManagedTeam(teamId: string) {
  const user = await requireStaff();
  const team = await db.query.teams.findFirst({ where: eq(teams.id, teamId) });
  if (!team) notFound();
  if (!(await canManageLeague(user, team.leagueId))) redirect("/manage");
  const league = (await db.query.leagues.findFirst({ where: eq(leagues.id, team.leagueId) }))!;
  const ps = await db.select().from(players).where(eq(players.teamId, team.id)).orderBy(asc(players.number));
  return { user, league, team, players: ps };
}

export async function leagueNews(leagueId: string) {
  return db.select().from(news).where(eq(news.leagueId, leagueId)).orderBy(asc(news.createdAt));
}

type M = typeof matches.$inferSelect;
/** Live matches plus unfinished ones kicking off within 36h either side; and past matches missing results. */
export function matchDayBuckets(ms: M[]) {
  const now = Date.now();
  const matchDay = ms
    .filter((m) => m.status === "live" || (m.status === "scheduled" && m.kickoff && Math.abs(m.kickoff.getTime() - now) < 36 * 3600_000))
    .sort((a, b) => (a.kickoff?.getTime() ?? 0) - (b.kickoff?.getTime() ?? 0));
  const needsResult = ms.filter((m) => m.status === "scheduled" && m.kickoff && m.kickoff.getTime() < now - 3 * 3600_000);
  return { matchDay, needsResult };
}

export function nextSundayISO() {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7));
  return d.toISOString().slice(0, 10);
}
