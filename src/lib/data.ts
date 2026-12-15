import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Competition, Division, League, Match, MatchEvent, News, Player, Season, Team, TeamEntry } from "@/db/schema";

const S = schema;

/** Public data is cached and tagged per league; every staff action calls updateTag() so changes show instantly. */
const live = () => cacheLife({ stale: 30, revalidate: 60, expire: 3600 });

export const leagueTag = (id: string) => `league:${id}`;
export const LEAGUES_TAG = "leagues";

export type LeagueCard = League & {
  seasonName: string | null;
  teamCount: number;
  liveCount: number;
  nextKickoff: Date | null;
};

/** All leagues for discovery. Unlisted leagues are excluded unless asked for. */
export async function getLeagueCards(includeUnlisted = false): Promise<LeagueCard[]> {
  "use cache";
  cacheTag(LEAGUES_TAG);
  live();
  const ls = await db.select().from(S.leagues).orderBy(desc(S.leagues.featured), asc(S.leagues.name));
  const visible = includeUnlisted ? ls : ls.filter((l) => l.listed);
  if (!visible.length) return [];
  const ids = visible.map((l) => l.id);
  const [ss, ents, ms] = await Promise.all([
    db.select().from(S.seasons).where(inArray(S.seasons.leagueId, ids)),
    db.select({ leagueId: S.teamEntries.leagueId, seasonId: S.teamEntries.seasonId, teamId: S.teamEntries.teamId }).from(S.teamEntries).where(inArray(S.teamEntries.leagueId, ids)),
    db
      .select({ leagueId: S.matches.leagueId, status: S.matches.status, kickoff: S.matches.kickoff, seasonId: S.matches.seasonId })
      .from(S.matches)
      .where(and(inArray(S.matches.leagueId, ids), inArray(S.matches.status, ["live", "scheduled"]))),
  ]);
  return visible.map((l) => {
    const season = currentSeason(ss.filter((s) => s.leagueId === l.id));
    const lm = ms.filter((m) => m.leagueId === l.id && m.seasonId === season?.id);
    const next = lm
      .filter((m) => m.status === "scheduled" && m.kickoff)
      .map((m) => m.kickoff!)
      .sort((a, b) => a.getTime() - b.getTime())[0];
    return {
      ...l,
      seasonName: season?.name ?? null,
      teamCount: new Set(ents.filter((e) => e.seasonId === season?.id).map((e) => e.teamId)).size,
      liveCount: lm.filter((m) => m.status === "live").length,
      nextKickoff: next ?? null,
    };
  });
}

export function currentSeason(ss: Season[]): Season | undefined {
  const sorted = [...ss].sort((a, b) => b.sort - a.sort);
  return sorted.find((s) => s.status === "current") ?? sorted.find((s) => s.status === "upcoming") ?? sorted[0];
}

export type LeagueMeta = {
  league: League;
  seasons: Season[]; // newest first
  competitions: Competition[];
  divisions: Division[];
  news: News[];
};

export async function getLeagueMeta(slug: string): Promise<LeagueMeta | null> {
  "use cache";
  cacheTag(LEAGUES_TAG);
  live();
  const league = await db.query.leagues.findFirst({ where: eq(S.leagues.slug, slug) });
  if (!league) return null;
  cacheTag(leagueTag(league.id));
  const [seasons, competitions, divisions, ns] = await Promise.all([
    db.select().from(S.seasons).where(eq(S.seasons.leagueId, league.id)).orderBy(desc(S.seasons.sort)),
    db.select().from(S.competitions).where(eq(S.competitions.leagueId, league.id)).orderBy(asc(S.competitions.sort)),
    db.select().from(S.divisions).where(eq(S.divisions.leagueId, league.id)).orderBy(asc(S.divisions.sort)),
    db.select().from(S.news).where(eq(S.news.leagueId, league.id)).orderBy(desc(S.news.pinned), desc(S.news.createdAt)),
  ]);
  return { league, seasons, competitions, divisions, news: ns };
}

export type SeasonData = {
  teams: Team[];
  entries: TeamEntry[];
  players: Player[];
  matches: Match[];
  events: MatchEvent[];
};

export async function getSeasonData(leagueId: string, seasonId: string): Promise<SeasonData> {
  "use cache";
  cacheTag(leagueTag(leagueId));
  live();
  const entries = await db.select().from(S.teamEntries).where(and(eq(S.teamEntries.leagueId, leagueId), eq(S.teamEntries.seasonId, seasonId)));
  const ms = await db
    .select()
    .from(S.matches)
    .where(and(eq(S.matches.leagueId, leagueId), eq(S.matches.seasonId, seasonId)))
    .orderBy(asc(S.matches.round), asc(S.matches.kickoff));
  const teamIds = [...new Set([...entries.map((e) => e.teamId), ...ms.flatMap((m) => [m.homeTeamId, m.awayTeamId])])];
  const [ts, ps, evs] = await Promise.all([
    teamIds.length ? db.select().from(S.teams).where(inArray(S.teams.id, teamIds)).orderBy(asc(S.teams.name)) : [],
    db.select().from(S.players).where(and(eq(S.players.leagueId, leagueId), eq(S.players.seasonId, seasonId))).orderBy(asc(S.players.number)),
    ms.length ? db.select().from(S.matchEvents).where(inArray(S.matchEvents.matchId, ms.map((m) => m.id))).orderBy(asc(S.matchEvents.minute)) : [],
  ]);
  return { teams: ts, entries, players: ps, matches: ms, events: evs };
}

/** All of a league's clubs (across seasons). */
export async function getLeagueTeams(leagueId: string): Promise<Team[]> {
  "use cache";
  cacheTag(leagueTag(leagueId));
  live();
  return db.select().from(S.teams).where(eq(S.teams.leagueId, leagueId)).orderBy(asc(S.teams.name));
}

export async function getMatchLocation(matchId: string): Promise<{ slug: string; leagueId: string; seasonId: string } | null> {
  "use cache";
  cacheTag(LEAGUES_TAG);
  live();
  const m = await db
    .select({ slug: S.leagues.slug, leagueId: S.matches.leagueId, seasonId: S.matches.seasonId })
    .from(S.matches)
    .innerJoin(S.leagues, eq(S.leagues.id, S.matches.leagueId))
    .where(eq(S.matches.id, matchId))
    .limit(1);
  return m[0] ?? null;
}

/** Live and upcoming matches across all listed leagues, for the platform home. */
export async function getPlatformLive(): Promise<{ match: Match; league: League; home: Team; away: Team }[]> {
  "use cache";
  cacheTag(LEAGUES_TAG);
  live();
  const ms = await db.select().from(S.matches).where(eq(S.matches.status, "live")).limit(24);
  if (!ms.length) return [];
  const [ls, ts] = await Promise.all([
    db.select().from(S.leagues).where(inArray(S.leagues.id, [...new Set(ms.map((m) => m.leagueId))])),
    db.select().from(S.teams).where(inArray(S.teams.id, [...new Set(ms.flatMap((m) => [m.homeTeamId, m.awayTeamId]))])),
  ]);
  return ms
    .map((m) => ({
      match: m,
      league: ls.find((l) => l.id === m.leagueId)!,
      home: ts.find((t) => t.id === m.homeTeamId)!,
      away: ts.find((t) => t.id === m.awayTeamId)!,
    }))
    .filter((x) => x.league?.listed);
}

/** Team names → league, for platform search. Listed leagues only. */
export async function getTeamIndex(): Promise<{ name: string; slug: string; teamId: string; leagueSlug: string; leagueName: string }[]> {
  "use cache";
  cacheTag(LEAGUES_TAG);
  live();
  const rows = await db
    .select({ name: S.teams.name, slug: S.teams.slug, teamId: S.teams.id, leagueSlug: S.leagues.slug, leagueName: S.leagues.name, listed: S.leagues.listed })
    .from(S.teams)
    .innerJoin(S.leagues, eq(S.leagues.id, S.teams.leagueId));
  return rows.filter((r) => r.listed).map(({ listed: _l, ...r }) => (void _l, r));
}
