import "server-only";
import { notFound } from "next/navigation";
import { currentSeason, getLeagueCards, getLeagueMeta, getSeasonData, type LeagueMeta, type SeasonData } from "./data";
import type { Competition, Division, Season } from "@/db/schema";

export type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export type LeagueView = LeagueMeta & {
  season: Season;
  isCurrent: boolean;
  competition: Competition | null;
  seasonCompetitions: Competition[];
  compDivisions: Division[];
  /** Everything in the selected season. */
  data: SeasonData;
  /** Only the selected competition's matches and events. */
  scoped: SeasonData;
  query: { season?: string; comp?: string };
};

export async function loadLeagueMeta(params: Promise<{ league: string }>) {
  const { league } = await params;
  const meta = await getLeagueMeta(league);
  if (!meta) notFound();
  return meta;
}

/** Resolves league + season (?season=slug) + competition (?comp=slug) for a public league page. */
export async function loadView(params: Promise<{ league: string }>, searchParams: Promise<SP>): Promise<LeagueView> {
  const [meta, sp] = await Promise.all([loadLeagueMeta(params), searchParams]);
  const cur = currentSeason(meta.seasons);
  if (!cur) notFound();
  const season = meta.seasons.find((s) => s.slug === one(sp.season)) ?? cur;
  const seasonCompetitions = meta.competitions.filter((c) => c.seasonId === season.id);
  const competition = seasonCompetitions.find((c) => c.slug === one(sp.comp)) ?? seasonCompetitions[0] ?? null;
  const compDivisions = competition ? meta.divisions.filter((d) => d.competitionId === competition.id) : [];
  const data = await getSeasonData(meta.league.id, season.id);
  const scoped = scopeToCompetition(data, competition?.id ?? null);
  return {
    ...meta,
    season,
    isCurrent: season.id === cur.id,
    competition,
    seasonCompetitions,
    compDivisions,
    data,
    scoped,
    query: {
      season: season.id === cur.id ? undefined : season.slug,
      comp: competition && competition.id !== seasonCompetitions[0]?.id ? competition.slug : undefined,
    },
  };
}

export function scopeToCompetition(data: SeasonData, competitionId: string | null): SeasonData {
  if (!competitionId) return data;
  const matches = data.matches.filter((m) => m.competitionId === competitionId);
  const ids = new Set(matches.map((m) => m.id));
  return { ...data, matches, events: data.events.filter((e) => ids.has(e.matchId)) };
}

/** Build a league URL that keeps the selected season and competition. */
export function leagueHref(slug: string, path = "", query: { season?: string; comp?: string; stat?: string } = {}) {
  const qs = new URLSearchParams();
  if (query.season) qs.set("season", query.season);
  if (query.comp) qs.set("comp", query.comp);
  if (query.stat) qs.set("stat", query.stat);
  const s = qs.toString();
  return `/${slug}${path ? `/${path}` : ""}${s ? `?${s}` : ""}`;
}

export async function leagueStaticParams() {
  const leagues = await getLeagueCards(true);
  // Cache Components needs at least one param to validate the route at build time. On a fresh,
  // empty database (a first deploy) use a slug no league can take: reserved slugs can't start with "_".
  if (!leagues.length) return [{ league: "_none" }];
  return leagues.map((l) => ({ league: l.slug }));
}
