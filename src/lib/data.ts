import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import type { League, Match, MatchEvent, News, Player, Team } from "@/db/schema";

const { leagues, teams, players, matches, matchEvents, news } = schema;

/** Public data is cached and tagged; manager actions call updateTag() so changes show instantly. */
const live = () => cacheLife({ stale: 30, revalidate: 60, expire: 3600 });

export const leagueTag = (id: string) => `league:${id}`;
export const LEAGUES_TAG = "leagues";

export type LeagueSummary = League & { teamCount: number };

export async function getLeagues(): Promise<LeagueSummary[]> {
  "use cache";
  cacheTag(LEAGUES_TAG);
  live();
  const ls = await db.select().from(leagues).orderBy(desc(leagues.featured), asc(leagues.name));
  const ts = await db.select({ leagueId: teams.leagueId }).from(teams);
  return ls.map((l) => ({ ...l, teamCount: ts.filter((t) => t.leagueId === l.id).length }));
}

export type LeagueBundle = {
  league: League;
  teams: Team[];
  players: Player[];
  matches: Match[];
  events: MatchEvent[];
  news: News[];
};

export async function getLeagueBundle(slug: string): Promise<LeagueBundle | null> {
  "use cache";
  cacheTag(LEAGUES_TAG);
  live();
  const league = await db.query.leagues.findFirst({ where: eq(leagues.slug, slug) });
  if (!league) return null;
  cacheTag(leagueTag(league.id));
  const ts = await db.select().from(teams).where(eq(teams.leagueId, league.id)).orderBy(asc(teams.name));
  const teamIds = ts.map((t) => t.id);
  const [ps, ms, ns] = await Promise.all([
    teamIds.length ? db.select().from(players).where(inArray(players.teamId, teamIds)).orderBy(asc(players.number)) : [],
    db.select().from(matches).where(eq(matches.leagueId, league.id)).orderBy(asc(matches.round), asc(matches.kickoff)),
    db.select().from(news).where(eq(news.leagueId, league.id)).orderBy(desc(news.pinned), desc(news.createdAt)),
  ]);
  const matchIds = ms.map((m) => m.id);
  const evs = matchIds.length
    ? await db.select().from(matchEvents).where(inArray(matchEvents.matchId, matchIds)).orderBy(asc(matchEvents.minute))
    : [];
  return { league, teams: ts, players: ps, matches: ms, events: evs, news: ns };
}

export async function getMatchLeagueSlug(matchId: string): Promise<string | null> {
  "use cache";
  cacheTag(LEAGUES_TAG);
  live();
  const m = await db
    .select({ slug: leagues.slug })
    .from(matches)
    .innerJoin(leagues, eq(leagues.id, matches.leagueId))
    .where(eq(matches.id, matchId))
    .limit(1);
  return m[0]?.slug ?? null;
}

export async function getFeaturedLeagueSlug(): Promise<string | null> {
  const all = await getLeagues();
  return all[0]?.slug ?? null;
}
