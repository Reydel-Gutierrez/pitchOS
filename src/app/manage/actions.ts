"use server";

import bcrypt from "bcryptjs";
import { and, eq, inArray } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin, requireLeagueAccess } from "@/lib/auth";
import { LEAGUES_TAG, leagueTag } from "@/lib/data";
import { roundRobin } from "@/lib/fixtures";
import { fromLocalInput, slugify } from "@/lib/format";
import { HEX, int, optStr, str, type ActionState } from "@/lib/actions-util";

const { leagues, teams, players, matches, matchEvents, news, users, leagueManagers } = schema;

function bust(leagueId: string) {
  updateTag(leagueTag(leagueId));
  updateTag(LEAGUES_TAG);
}

async function leagueOf(table: "match" | "team", id: string) {
  if (table === "match") {
    const m = await db.query.matches.findFirst({ where: eq(matches.id, id) });
    return m ? { leagueId: m.leagueId, match: m } : null;
  }
  const t = await db.query.teams.findFirst({ where: eq(teams.id, id) });
  return t ? { leagueId: t.leagueId, team: t } : null;
}

async function uniqueLeagueSlug(name: string, exceptId?: string) {
  const base = slugify(name) || "league";
  let slug = base;
  for (let i = 2; ; i++) {
    const hit = await db.query.leagues.findFirst({ where: eq(leagues.slug, slug) });
    if (!hit || hit.id === exceptId) return slug;
    slug = `${base}-${i}`;
  }
}

/* ───────────── Leagues ───────────── */

export async function createLeague(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = str(fd, "name");
  const season = str(fd, "season");
  if (!name || !season) return { error: "Name and season are required." };
  const [l] = await db
    .insert(leagues)
    .values({
      name,
      season,
      slug: await uniqueLeagueSlug(name),
      description: optStr(fd, "description"),
      location: optStr(fd, "location"),
      timezone: str(fd, "timezone") || "America/New_York",
    })
    .returning();
  bust(l.id);
  redirect(`/manage/l/${l.id}`);
}

export async function updateLeague(_: ActionState, fd: FormData): Promise<ActionState> {
  const id = str(fd, "leagueId");
  await requireLeagueAccess(id);
  const name = str(fd, "name");
  const season = str(fd, "season");
  if (!name || !season) return { error: "Name and season are required." };
  const timezone = str(fd, "timezone");
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    return { error: "That time zone isn't recognized (example: America/New_York)." };
  }
  await db
    .update(leagues)
    .set({
      name,
      season,
      description: optStr(fd, "description"),
      location: optStr(fd, "location"),
      timezone,
      pointsWin: int(fd, "pointsWin") ?? 3,
      pointsDraw: int(fd, "pointsDraw") ?? 1,
      featured: fd.get("featured") === "on",
    })
    .where(eq(leagues.id, id));
  bust(id);
  return { ok: "League saved." };
}

export async function deleteLeague(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "leagueId");
  await db.delete(leagues).where(eq(leagues.id, id));
  bust(id);
  redirect("/manage");
}

/* ───────────── Teams & players ───────────── */

export async function createTeam(_: ActionState, fd: FormData): Promise<ActionState> {
  const leagueId = str(fd, "leagueId");
  await requireLeagueAccess(leagueId);
  const name = str(fd, "name");
  if (!name) return { error: "Team name is required." };
  const shortName = (str(fd, "shortName") || name.replace(/[^A-Za-z]/g, "").slice(0, 3)).toUpperCase().slice(0, 4);
  const color = str(fd, "color");
  const color2 = str(fd, "color2");
  let slug = slugify(name) || "team";
  const existing = await db.select({ slug: teams.slug }).from(teams).where(eq(teams.leagueId, leagueId));
  if (existing.some((t) => t.slug === slug)) slug = `${slug}-${existing.length + 1}`;
  await db.insert(teams).values({
    leagueId,
    name,
    shortName,
    slug,
    color: HEX.test(color) ? color : "#111111",
    color2: HEX.test(color2) ? color2 : "#ffffff",
    coach: optStr(fd, "coach"),
  });
  bust(leagueId);
  return { ok: `${name} added.` };
}

export async function updateTeam(_: ActionState, fd: FormData): Promise<ActionState> {
  const found = await leagueOf("team", str(fd, "teamId"));
  if (!found) return { error: "Team not found." };
  await requireLeagueAccess(found.leagueId);
  const name = str(fd, "name");
  if (!name) return { error: "Team name is required." };
  const color = str(fd, "color");
  const color2 = str(fd, "color2");
  await db
    .update(teams)
    .set({
      name,
      shortName: (str(fd, "shortName") || found.team!.shortName).toUpperCase().slice(0, 4),
      color: HEX.test(color) ? color : found.team!.color,
      color2: HEX.test(color2) ? color2 : found.team!.color2,
      coach: optStr(fd, "coach"),
    })
    .where(eq(teams.id, found.team!.id));
  bust(found.leagueId);
  return { ok: "Team saved." };
}

export async function deleteTeam(fd: FormData) {
  const found = await leagueOf("team", str(fd, "teamId"));
  if (!found) return;
  await requireLeagueAccess(found.leagueId);
  await db.delete(teams).where(eq(teams.id, found.team!.id));
  bust(found.leagueId);
  redirect(`/manage/l/${found.leagueId}/teams`);
}

export async function addPlayers(_: ActionState, fd: FormData): Promise<ActionState> {
  const found = await leagueOf("team", str(fd, "teamId"));
  if (!found) return { error: "Team not found." };
  await requireLeagueAccess(found.leagueId);
  // Accepts one player per line: "10 Leo Silva FW" / "Leo Silva" / "7, Ana Ruiz, MF"
  const lines = str(fd, "players").split("\n").map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return { error: "Add at least one player name." };
  const rows = lines.map((line) => {
    const parts = line.split(/[,\t]| {2,}/).map((p) => p.trim()).filter(Boolean);
    let text = parts.length > 1 ? parts.join(" ") : line;
    let number: number | null = null;
    let position: "GK" | "DF" | "MF" | "FW" | null = null;
    const num = text.match(/^#?(\d{1,2})\s+/);
    if (num) {
      number = Number(num[1]);
      text = text.slice(num[0].length);
    }
    const pos = text.match(/\s+(GK|DF|MF|FW)$/i);
    if (pos) {
      position = pos[1].toUpperCase() as "GK" | "DF" | "MF" | "FW";
      text = text.slice(0, -pos[0].length);
    }
    return { teamId: found.team!.id, name: text.trim(), number, position };
  });
  await db.insert(players).values(rows.filter((r) => r.name));
  bust(found.leagueId);
  return { ok: `Added ${rows.length} player${rows.length > 1 ? "s" : ""}.` };
}

export async function updatePlayer(fd: FormData) {
  const p = await db.query.players.findFirst({ where: eq(players.id, str(fd, "playerId")) });
  if (!p) return;
  const found = await leagueOf("team", p.teamId);
  if (!found) return;
  await requireLeagueAccess(found.leagueId);
  const pos = str(fd, "position");
  await db
    .update(players)
    .set({
      name: str(fd, "name") || p.name,
      number: int(fd, "number"),
      position: (["GK", "DF", "MF", "FW"].includes(pos) ? pos : null) as "GK" | "DF" | "MF" | "FW" | null,
    })
    .where(eq(players.id, p.id));
  bust(found.leagueId);
}

export async function deletePlayer(fd: FormData) {
  const p = await db.query.players.findFirst({ where: eq(players.id, str(fd, "playerId")) });
  if (!p) return;
  const found = await leagueOf("team", p.teamId);
  if (!found) return;
  await requireLeagueAccess(found.leagueId);
  await db.delete(players).where(eq(players.id, p.id));
  bust(found.leagueId);
}

/* ───────────── Schedule ───────────── */

export async function generateSchedule(_: ActionState, fd: FormData): Promise<ActionState> {
  const leagueId = str(fd, "leagueId");
  await requireLeagueAccess(leagueId);
  const league = await db.query.leagues.findFirst({ where: eq(leagues.id, leagueId) });
  if (!league) return { error: "League not found." };
  const ts = await db.select().from(teams).where(eq(teams.leagueId, leagueId));
  if (ts.length < 2) return { error: "Add at least two teams first." };
  const firstDate = str(fd, "firstDate");
  const times = str(fd, "times").split(",").map((t) => t.trim()).filter((t) => /^\d{1,2}:\d{2}$/.test(t));
  const venues = str(fd, "venues").split(",").map((v) => v.trim()).filter(Boolean);
  const daysBetween = Math.max(1, int(fd, "daysBetween") ?? 7);
  const doubleRound = fd.get("doubleRound") === "on";
  const replace = fd.get("replace") === "on";
  if (!firstDate) return { error: "Pick the date of the first matchday." };
  if (!times.length) times.push("10:00");

  const existing = await db.select({ id: matches.id, status: matches.status, round: matches.round }).from(matches).where(eq(matches.leagueId, leagueId));
  if (existing.length && !replace) return { error: "This league already has matches. Tick “Replace unplayed matches” to rebuild the schedule." };
  if (existing.some((m) => m.status === "finished" || m.status === "live") && replace) {
    // Keep played matches; only remove unplayed ones.
    const unplayed = existing.filter((m) => m.status === "scheduled" || m.status === "postponed").map((m) => m.id);
    if (unplayed.length) await db.delete(matches).where(inArray(matches.id, unplayed));
  } else if (replace && existing.length) {
    await db.delete(matches).where(eq(matches.leagueId, leagueId));
  }
  const kept = await db.select({ round: matches.round }).from(matches).where(eq(matches.leagueId, leagueId));
  const roundOffset = kept.reduce((m, r) => Math.max(m, r.round), 0);

  const rounds = roundRobin(ts, doubleRound);
  const rows: (typeof matches.$inferInsert)[] = [];
  const [y, mo, d] = firstDate.split("-").map(Number);
  rounds.forEach((pairs, r) => {
    const day = new Date(Date.UTC(y, mo - 1, d + r * daysBetween));
    const dayStr = day.toISOString().slice(0, 10);
    pairs.forEach(([home, away], i) => {
      const time = times[Math.floor(i / Math.max(1, venues.length || 1)) % times.length] ?? times[0];
      rows.push({
        leagueId,
        round: roundOffset + r + 1,
        homeTeamId: home.id,
        awayTeamId: away.id,
        kickoff: fromLocalInput(`${dayStr}T${time.padStart(5, "0")}`, league.timezone),
        venue: venues.length ? venues[i % venues.length] : null,
      });
    });
  });
  if (rows.length) await db.insert(matches).values(rows);
  bust(leagueId);
  return { ok: `Created ${rows.length} matches across ${rounds.length} matchdays.` };
}

export async function createMatch(_: ActionState, fd: FormData): Promise<ActionState> {
  const leagueId = str(fd, "leagueId");
  await requireLeagueAccess(leagueId);
  const league = await db.query.leagues.findFirst({ where: eq(leagues.id, leagueId) });
  const home = str(fd, "homeTeamId");
  const away = str(fd, "awayTeamId");
  if (!league) return { error: "League not found." };
  if (!home || !away || home === away) return { error: "Pick two different teams." };
  await db.insert(matches).values({
    leagueId,
    homeTeamId: home,
    awayTeamId: away,
    round: int(fd, "round") ?? 1,
    kickoff: fromLocalInput(str(fd, "kickoff"), league.timezone),
    venue: optStr(fd, "venue"),
  });
  bust(leagueId);
  return { ok: "Match added." };
}

export async function updateMatch(_: ActionState, fd: FormData): Promise<ActionState> {
  const found = await leagueOf("match", str(fd, "matchId"));
  if (!found) return { error: "Match not found." };
  await requireLeagueAccess(found.leagueId);
  const league = await db.query.leagues.findFirst({ where: eq(leagues.id, found.leagueId) });
  const status = str(fd, "status") as "scheduled" | "live" | "finished" | "postponed";
  if (!["scheduled", "live", "finished", "postponed"].includes(status)) return { error: "Invalid status." };
  const hs = int(fd, "homeScore");
  const as = int(fd, "awayScore");
  if ((status === "finished" || status === "live") && (hs == null || as == null)) return { error: "Enter both scores." };
  await db
    .update(matches)
    .set({
      status,
      homeScore: status === "scheduled" || status === "postponed" ? null : hs,
      awayScore: status === "scheduled" || status === "postponed" ? null : as,
      kickoff: fromLocalInput(str(fd, "kickoff"), league!.timezone),
      venue: optStr(fd, "venue"),
      round: int(fd, "round") ?? found.match!.round,
      notes: optStr(fd, "notes"),
    })
    .where(eq(matches.id, found.match!.id));
  bust(found.leagueId);
  return { ok: status === "finished" ? "Final score saved. The table is updated." : "Match saved." };
}

export async function deleteMatch(fd: FormData) {
  const found = await leagueOf("match", str(fd, "matchId"));
  if (!found) return;
  await requireLeagueAccess(found.leagueId);
  await db.delete(matches).where(eq(matches.id, found.match!.id));
  bust(found.leagueId);
  redirect(`/manage/l/${found.leagueId}`);
}

export async function addEvent(_: ActionState, fd: FormData): Promise<ActionState> {
  const found = await leagueOf("match", str(fd, "matchId"));
  if (!found) return { error: "Match not found." };
  await requireLeagueAccess(found.leagueId);
  const m = found.match!;
  const type = str(fd, "type") as "goal" | "penalty" | "own_goal" | "yellow" | "red";
  if (!["goal", "penalty", "own_goal", "yellow", "red"].includes(type)) return { error: "Pick an event type." };
  const playerId = optStr(fd, "playerId");
  let teamId = str(fd, "teamId");
  if (playerId) {
    const p = await db.query.players.findFirst({ where: eq(players.id, playerId) });
    if (!p || (p.teamId !== m.homeTeamId && p.teamId !== m.awayTeamId)) return { error: "That player isn't in this match." };
    teamId = p.teamId;
  }
  if (teamId !== m.homeTeamId && teamId !== m.awayTeamId) return { error: "Pick a team." };
  // An own goal counts for the opponent: record the beneficiary team on the event.
  const creditTeam = type === "own_goal" ? (teamId === m.homeTeamId ? m.awayTeamId : m.homeTeamId) : teamId;
  await db.insert(matchEvents).values({ matchId: m.id, teamId: creditTeam, playerId, type, minute: int(fd, "minute") });

  // Keep the score in sync with goals when the match is live or finished.
  if (fd.get("syncScore") === "on" && (type === "goal" || type === "penalty" || type === "own_goal")) {
    const isHome = creditTeam === m.homeTeamId;
    await db
      .update(matches)
      .set({
        status: m.status === "scheduled" ? "live" : m.status,
        homeScore: (m.homeScore ?? 0) + (isHome ? 1 : 0),
        awayScore: (m.awayScore ?? 0) + (isHome ? 0 : 1),
      })
      .where(eq(matches.id, m.id));
  }
  bust(found.leagueId);
  return { ok: "Event added." };
}

export async function deleteEvent(fd: FormData) {
  const ev = await db.query.matchEvents.findFirst({ where: eq(matchEvents.id, str(fd, "eventId")) });
  if (!ev) return;
  const found = await leagueOf("match", ev.matchId);
  if (!found) return;
  await requireLeagueAccess(found.leagueId);
  await db.delete(matchEvents).where(eq(matchEvents.id, ev.id));
  bust(found.leagueId);
}

/** One-tap score buttons for match day: +1 / -1 for a side. */
export async function bumpScore(fd: FormData) {
  const found = await leagueOf("match", str(fd, "matchId"));
  if (!found) return;
  await requireLeagueAccess(found.leagueId);
  const m = found.match!;
  const side = str(fd, "side");
  const delta = str(fd, "delta") === "-1" ? -1 : 1;
  const hs = Math.max(0, (m.homeScore ?? 0) + (side === "home" ? delta : 0));
  const as = Math.max(0, (m.awayScore ?? 0) + (side === "away" ? delta : 0));
  await db
    .update(matches)
    .set({ homeScore: hs, awayScore: as, status: m.status === "scheduled" ? "live" : m.status })
    .where(eq(matches.id, m.id));
  bust(found.leagueId);
}

export async function setMatchStatus(fd: FormData) {
  const found = await leagueOf("match", str(fd, "matchId"));
  if (!found) return;
  await requireLeagueAccess(found.leagueId);
  const status = str(fd, "status") as "live" | "finished" | "scheduled";
  const m = found.match!;
  await db
    .update(matches)
    .set({
      status,
      homeScore: status === "scheduled" ? null : (m.homeScore ?? 0),
      awayScore: status === "scheduled" ? null : (m.awayScore ?? 0),
    })
    .where(eq(matches.id, m.id));
  bust(found.leagueId);
}

/* ───────────── News ───────────── */

export async function createNews(_: ActionState, fd: FormData): Promise<ActionState> {
  const leagueId = str(fd, "leagueId");
  await requireLeagueAccess(leagueId);
  const title = str(fd, "title");
  const body = str(fd, "body");
  if (!title || !body) return { error: "Add a title and a message." };
  await db.insert(news).values({ leagueId, title, body, pinned: fd.get("pinned") === "on" });
  bust(leagueId);
  return { ok: "Posted." };
}

export async function deleteNews(fd: FormData) {
  const n = await db.query.news.findFirst({ where: eq(news.id, str(fd, "newsId")) });
  if (!n) return;
  await requireLeagueAccess(n.leagueId);
  await db.delete(news).where(eq(news.id, n.id));
  bust(n.leagueId);
}

/* ───────────── Users (admin) ───────────── */

export async function createUser(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const email = str(fd, "email").toLowerCase();
  const name = str(fd, "name");
  const password = str(fd, "password");
  const role = str(fd, "role") as "admin" | "manager" | "fan";
  if (!email.includes("@") || !name) return { error: "Name and a valid email are required." };
  if (password.length < 8) return { error: "Temporary password must be at least 8 characters." };
  if (!["admin", "manager", "fan"].includes(role)) return { error: "Pick a role." };
  const exists = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (exists) return { error: "A user with that email already exists." };
  const [u] = await db.insert(users).values({ email, name, role, passwordHash: await bcrypt.hash(password, 10) }).returning();
  const leagueId = optStr(fd, "leagueId");
  if (leagueId && role === "manager") await db.insert(leagueManagers).values({ leagueId, userId: u.id });
  refresh();
  return { ok: `${name} can now sign in with ${email}. Share the temporary password with them privately.` };
}

export async function setUserRole(fd: FormData) {
  const me = await requireAdmin();
  const id = str(fd, "userId");
  const role = str(fd, "role") as "admin" | "manager" | "fan";
  if (id === me.id || !["admin", "manager", "fan"].includes(role)) return;
  await db.update(users).set({ role }).where(eq(users.id, id));
  refresh();
}

export async function toggleLeagueManager(fd: FormData) {
  await requireAdmin();
  const userId = str(fd, "userId");
  const leagueId = str(fd, "leagueId");
  const where = and(eq(leagueManagers.userId, userId), eq(leagueManagers.leagueId, leagueId));
  const hit = await db.query.leagueManagers.findFirst({ where });
  if (hit) await db.delete(leagueManagers).where(where);
  else {
    await db.insert(leagueManagers).values({ userId, leagueId });
    await db.update(users).set({ role: "manager" }).where(and(eq(users.id, userId), eq(users.role, "fan")));
  }
  refresh();
}

export async function resetUserPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const password = str(fd, "password");
  if (password.length < 8) return { error: "At least 8 characters." };
  await db.update(users).set({ passwordHash: await bcrypt.hash(password, 10) }).where(eq(users.id, str(fd, "userId")));
  return { ok: "Password reset." };
}

export async function deleteUser(fd: FormData) {
  const me = await requireAdmin();
  const id = str(fd, "userId");
  if (id === me.id) return;
  await db.delete(users).where(eq(users.id, id));
  refresh();
}
