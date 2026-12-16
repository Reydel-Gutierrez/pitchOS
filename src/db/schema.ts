import { sqliteTable, text, integer, blob, primaryKey, index, uniqueIndex } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

/*
 * PitchOS data model. The league is the tenant: every row below a league
 * carries league_id so authorization can always resolve "which league owns this?"
 * on the server, without trusting anything the browser sends.
 */

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);
const leagueRef = () =>
  text("league_id")
    .notNull()
    .references(() => leagues.id, { onDelete: "cascade" });

/* ───────── People ───────── */

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  /** Platform role. League staff roles live in league_members. */
  role: text("role", { enum: ["admin", "user"] }).notNull().default("user"),
  createdAt: createdAt(),
});

export const LEAGUE_ROLES = ["owner", "manager", "scorekeeper"] as const;
export type LeagueRole = (typeof LEAGUE_ROLES)[number];

export const leagueMembers = sqliteTable(
  "league_members",
  {
    leagueId: leagueRef(),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: LEAGUE_ROLES }).notNull().default("manager"),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.leagueId, t.userId] }), index("members_user_idx").on(t.userId)],
);

export const follows = sqliteTable(
  "follows",
  {
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["league", "team"] }).notNull(),
    targetId: text("target_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.kind, t.targetId] })],
);

/* ───────── Tenant ───────── */

export const leagues = sqliteTable("leagues", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  city: text("city"),
  location: text("location"),
  timezone: text("timezone").notNull().default("America/New_York"),
  color: text("color").notNull().default("#111111"),
  logoAssetId: text("logo_asset_id"),
  bannerAssetId: text("banner_asset_id"),
  listed: integer("listed", { mode: "boolean" }).notNull().default(true),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

/** Uploaded images (logos, banners, crests), stored in the database so no extra storage service is needed. */
export const assets = sqliteTable("assets", {
  id: id(),
  leagueId: leagueRef(),
  mime: text("mime").notNull(),
  data: blob("data", { mode: "buffer" }).notNull(),
  createdAt: createdAt(),
});

/* ───────── Competition structure ───────── */

export const seasons = sqliteTable(
  "seasons",
  {
    id: id(),
    leagueId: leagueRef(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    status: text("status", { enum: ["upcoming", "current", "archived"] }).notNull().default("current"),
    sort: integer("sort").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("seasons_league_slug").on(t.leagueId, t.slug)],
);

export const competitions = sqliteTable(
  "competitions",
  {
    id: id(),
    leagueId: leagueRef(),
    seasonId: text("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    type: text("type", { enum: ["league", "cup"] }).notNull().default("league"),
    pointsWin: integer("points_win").notNull().default(3),
    pointsDraw: integer("points_draw").notNull().default(1),
    /** Rows above this line in each division's table are highlighted (playoff places). 0 = none. */
    playoffSpots: integer("playoff_spots").notNull().default(4),
    sort: integer("sort").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("competitions_season_idx").on(t.seasonId)],
);

export const divisions = sqliteTable(
  "divisions",
  {
    id: id(),
    leagueId: leagueRef(),
    competitionId: text("competition_id").notNull().references(() => competitions.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sort: integer("sort").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("divisions_comp_idx").on(t.competitionId)],
);

/* ───────── Clubs ───────── */

/** A club in a league. Persists across seasons so its history stays connected. */
export const teams = sqliteTable(
  "teams",
  {
    id: id(),
    leagueId: leagueRef(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    shortName: text("short_name").notNull(),
    color: text("color").notNull().default("#3b82f6"),
    color2: text("color2").notNull().default("#ffffff"),
    logoAssetId: text("logo_asset_id"),
    coach: text("coach"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("teams_league_slug").on(t.leagueId, t.slug)],
);

/** A team placed in one division of one season's competition. */
export const teamEntries = sqliteTable(
  "team_entries",
  {
    id: id(),
    leagueId: leagueRef(),
    seasonId: text("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    divisionId: text("division_id").notNull().references(() => divisions.id, { onDelete: "cascade" }),
    teamId: text("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("entries_div_team").on(t.divisionId, t.teamId), index("entries_season_idx").on(t.seasonId)],
);

/** A player on a team's roster for one season. Copied forward when a new season starts. */
export const players = sqliteTable(
  "players",
  {
    id: id(),
    leagueId: leagueRef(),
    seasonId: text("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    teamId: text("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    number: integer("number"),
    position: text("position", { enum: ["GK", "DF", "MF", "FW"] }),
    photoAssetId: text("photo_asset_id").references(() => assets.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("players_team_season_idx").on(t.teamId, t.seasonId)],
);

/* ───────── Matches ───────── */

export const matches = sqliteTable(
  "matches",
  {
    id: id(),
    leagueId: leagueRef(),
    seasonId: text("season_id").notNull().references(() => seasons.id, { onDelete: "cascade" }),
    competitionId: text("competition_id").notNull().references(() => competitions.id, { onDelete: "cascade" }),
    divisionId: text("division_id").references(() => divisions.id, { onDelete: "set null" }),
    round: integer("round").notNull().default(1),
    homeTeamId: text("home_team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    awayTeamId: text("away_team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    kickoff: integer("kickoff", { mode: "timestamp" }),
    venue: text("venue"),
    status: text("status", { enum: ["scheduled", "live", "finished", "postponed"] }).notNull().default("scheduled"),
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    notes: text("notes"),
    /** A YouTube link for the match: a live stream before/during, the full replay after. */
    videoUrl: text("video_url"),
    createdAt: createdAt(),
  },
  (t) => [index("matches_season_idx").on(t.seasonId), index("matches_league_status_idx").on(t.leagueId, t.status)],
);

export const matchEvents = sqliteTable(
  "match_events",
  {
    id: id(),
    leagueId: leagueRef(),
    matchId: text("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    teamId: text("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    playerId: text("player_id").references(() => players.id, { onDelete: "set null" }),
    assistPlayerId: text("assist_player_id").references(() => players.id, { onDelete: "set null" }),
    type: text("type", { enum: ["goal", "own_goal", "penalty", "yellow", "red"] }).notNull(),
    minute: integer("minute"),
    createdAt: createdAt(),
  },
  (t) => [index("events_match_idx").on(t.matchId)],
);

export const news = sqliteTable("news", {
  id: id(),
  leagueId: leagueRef(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export type User = typeof users.$inferSelect;
export type League = typeof leagues.$inferSelect;
export type Season = typeof seasons.$inferSelect;
export type Competition = typeof competitions.$inferSelect;
export type Division = typeof divisions.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type TeamEntry = typeof teamEntries.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type MatchEvent = typeof matchEvents.$inferSelect;
export type News = typeof news.$inferSelect;
