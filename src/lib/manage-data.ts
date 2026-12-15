import "server-only";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db, schema } from "@/db";
import { leagueRole, memberships, requireStaff, requireUser, type CurrentUser } from "./auth";
import { allows, NEEDS } from "./permissions";
import { currentSeason } from "./data";

const S = schema;

/** Leagues the user can work in, with their role. Admins see every league. */
export async function staffLeagues(user: CurrentUser) {
  if (user.role === "admin") {
    const ls = await db.select().from(S.leagues).orderBy(asc(S.leagues.name));
    return ls.map((league) => ({ league, role: "admin" as const }));
  }
  const ms = await memberships(user.id);
  if (!ms.length) return [];
  const ls = await db.select().from(S.leagues).where(inArray(S.leagues.id, ms.map((m) => m.leagueId))).orderBy(asc(S.leagues.name));
  return ls.map((league) => ({ league, role: ms.find((m) => m.leagueId === league.id)!.role }));
}

/** Loads a league for a management page and checks the user's role. Uncached: staff always see fresh data. */
export async function loadManagedLeague(leagueId: string, need: keyof typeof NEEDS = "score", seasonId?: string) {
  const user = await requireStaff();
  const league = await db.query.leagues.findFirst({ where: eq(S.leagues.id, leagueId) });
  if (!league) notFound();
  const role = await leagueRole(user, league.id);
  if (!allows(role, NEEDS[need])) redirect("/manage");
  const seasons = await db.select().from(S.seasons).where(eq(S.seasons.leagueId, league.id)).orderBy(desc(S.seasons.sort));
  const season = seasons.find((s) => s.id === seasonId) ?? currentSeason(seasons) ?? null;
  const [competitions, divisions] = await Promise.all([
    db.select().from(S.competitions).where(eq(S.competitions.leagueId, league.id)).orderBy(asc(S.competitions.sort)),
    db.select().from(S.divisions).where(eq(S.divisions.leagueId, league.id)).orderBy(asc(S.divisions.sort)),
  ]);
  const teams = await db.select().from(S.teams).where(eq(S.teams.leagueId, league.id)).orderBy(asc(S.teams.name));
  const [entries, matches] = season
    ? await Promise.all([
        db.select().from(S.teamEntries).where(and(eq(S.teamEntries.leagueId, league.id), eq(S.teamEntries.seasonId, season.id))),
        db.select().from(S.matches).where(and(eq(S.matches.leagueId, league.id), eq(S.matches.seasonId, season.id))).orderBy(asc(S.matches.round), asc(S.matches.kickoff)),
      ])
    : [[], []];
  const seasonComps = season ? competitions.filter((c) => c.seasonId === season.id) : [];
  const seasonDivs = divisions.filter((d) => seasonComps.some((c) => c.id === d.competitionId));
  return { user, role: role!, league, seasons, season, competitions, divisions, seasonComps, seasonDivs, teams, entries, matches };
}

export async function loadManagedMatch(matchId: string) {
  const user = await requireUser();
  const match = await db.query.matches.findFirst({ where: eq(S.matches.id, matchId) });
  if (!match) notFound();
  const role = await leagueRole(user, match.leagueId);
  if (!allows(role, NEEDS.score)) redirect("/manage");
  const league = (await db.query.leagues.findFirst({ where: eq(S.leagues.id, match.leagueId) }))!;
  const ts = await db.select().from(S.teams).where(inArray(S.teams.id, [match.homeTeamId, match.awayTeamId]));
  const ps = await db
    .select()
    .from(S.players)
    .where(and(eq(S.players.seasonId, match.seasonId), inArray(S.players.teamId, [match.homeTeamId, match.awayTeamId])))
    .orderBy(asc(S.players.number));
  const evs = await db.select().from(S.matchEvents).where(eq(S.matchEvents.matchId, match.id)).orderBy(asc(S.matchEvents.minute));
  return {
    user,
    role: role!,
    league,
    match,
    home: ts.find((t) => t.id === match.homeTeamId)!,
    away: ts.find((t) => t.id === match.awayTeamId)!,
    players: ps,
    events: evs,
  };
}

export async function loadManagedTeam(teamId: string, seasonId?: string) {
  const user = await requireUser();
  const team = await db.query.teams.findFirst({ where: eq(S.teams.id, teamId) });
  if (!team) notFound();
  const role = await leagueRole(user, team.leagueId);
  if (!allows(role, NEEDS.manage)) redirect("/manage");
  const league = (await db.query.leagues.findFirst({ where: eq(S.leagues.id, team.leagueId) }))!;
  const seasons = await db.select().from(S.seasons).where(eq(S.seasons.leagueId, league.id)).orderBy(desc(S.seasons.sort));
  const season = seasons.find((s) => s.id === seasonId) ?? currentSeason(seasons) ?? null;
  const ps = season
    ? await db.select().from(S.players).where(and(eq(S.players.teamId, team.id), eq(S.players.seasonId, season.id))).orderBy(asc(S.players.number))
    : [];
  return { user, role: role!, league, team, seasons, season, players: ps };
}

export async function leagueNews(leagueId: string) {
  return db.select().from(S.news).where(eq(S.news.leagueId, leagueId)).orderBy(desc(S.news.createdAt));
}

export async function leagueStaff(leagueId: string) {
  return db
    .select({ userId: S.users.id, name: S.users.name, email: S.users.email, role: S.leagueMembers.role })
    .from(S.leagueMembers)
    .innerJoin(S.users, eq(S.users.id, S.leagueMembers.userId))
    .where(eq(S.leagueMembers.leagueId, leagueId))
    .orderBy(asc(S.users.name));
}

type M = typeof S.matches.$inferSelect;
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
