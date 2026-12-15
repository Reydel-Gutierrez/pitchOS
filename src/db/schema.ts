import { sqliteTable, text, integer, primaryKey, index } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

const id = () =>
  text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () =>
  integer("created_at", { mode: "timestamp" })
    .notNull()
    .default(sql`(unixepoch())`);

export const users = sqliteTable("users", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  role: text("role", { enum: ["admin", "manager", "fan"] }).notNull().default("fan"),
  favoriteTeamId: text("favorite_team_id"),
  createdAt: createdAt(),
});

export const leagues = sqliteTable("leagues", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  season: text("season").notNull(),
  description: text("description"),
  location: text("location"),
  timezone: text("timezone").notNull().default("America/New_York"),
  color: text("color").notNull().default("#22c55e"),
  pointsWin: integer("points_win").notNull().default(3),
  pointsDraw: integer("points_draw").notNull().default(1),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const leagueManagers = sqliteTable(
  "league_managers",
  {
    leagueId: text("league_id").notNull().references(() => leagues.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.leagueId, t.userId] })],
);

export const teams = sqliteTable(
  "teams",
  {
    id: id(),
    leagueId: text("league_id").notNull().references(() => leagues.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    shortName: text("short_name").notNull(),
    color: text("color").notNull().default("#3b82f6"),
    color2: text("color2").notNull().default("#ffffff"),
    coach: text("coach"),
    createdAt: createdAt(),
  },
  (t) => [index("teams_league_idx").on(t.leagueId)],
);

export const players = sqliteTable(
  "players",
  {
    id: id(),
    teamId: text("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    number: integer("number"),
    position: text("position", { enum: ["GK", "DF", "MF", "FW"] }),
    createdAt: createdAt(),
  },
  (t) => [index("players_team_idx").on(t.teamId)],
);

export const matches = sqliteTable(
  "matches",
  {
    id: id(),
    leagueId: text("league_id").notNull().references(() => leagues.id, { onDelete: "cascade" }),
    round: integer("round").notNull().default(1),
    homeTeamId: text("home_team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    awayTeamId: text("away_team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    kickoff: integer("kickoff", { mode: "timestamp" }),
    venue: text("venue"),
    status: text("status", { enum: ["scheduled", "live", "finished", "postponed"] })
      .notNull()
      .default("scheduled"),
    homeScore: integer("home_score"),
    awayScore: integer("away_score"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("matches_league_idx").on(t.leagueId)],
);

export const matchEvents = sqliteTable(
  "match_events",
  {
    id: id(),
    matchId: text("match_id").notNull().references(() => matches.id, { onDelete: "cascade" }),
    teamId: text("team_id").notNull().references(() => teams.id, { onDelete: "cascade" }),
    playerId: text("player_id").references(() => players.id, { onDelete: "set null" }),
    type: text("type", { enum: ["goal", "own_goal", "penalty", "yellow", "red"] }).notNull(),
    minute: integer("minute"),
    createdAt: createdAt(),
  },
  (t) => [index("events_match_idx").on(t.matchId)],
);

export const news = sqliteTable("news", {
  id: id(),
  leagueId: text("league_id").notNull().references(() => leagues.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  pinned: integer("pinned", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export type User = typeof users.$inferSelect;
export type League = typeof leagues.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Player = typeof players.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type MatchEvent = typeof matchEvents.$inferSelect;
export type News = typeof news.$inferSelect;
