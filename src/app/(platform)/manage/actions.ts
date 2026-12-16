"use server";

/*
 * Every staff action follows the same rule: load the record being changed,
 * read ITS league_id from the database, then authorize() against that league.
 * Ids from the form only say which record; they never decide which league.
 */

import bcrypt from "bcryptjs";
import { and, eq, inArray, ne } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { authorize, requireAdmin } from "@/lib/auth";
import { LEAGUES_TAG, leagueTag } from "@/lib/data";
import { roundRobin } from "@/lib/fixtures";
import { fromLocalInput, slugify } from "@/lib/format";
import { readImage } from "@/lib/images";
import { isReserved } from "@/lib/reserved";
import { HEX, int, optStr, str, type ActionState } from "@/lib/actions-util";
import type { LeagueRole } from "@/db/schema";

const S = schema;

function bust(leagueId: string) {
  updateTag(leagueTag(leagueId));
  updateTag(LEAGUES_TAG);
}

/** Loads one row of a league-owned table by id. */
async function row<T extends typeof S.matches | typeof S.teams | typeof S.seasons | typeof S.competitions | typeof S.divisions | typeof S.players | typeof S.matchEvents | typeof S.news | typeof S.leagues>(
  table: T,
  id: string,
) {
  const rows = await db.select().from(table as typeof S.matches).where(eq((table as typeof S.matches).id, id)).limit(1);
  return rows[0] as unknown as T["$inferSelect"] | undefined;
}

async function uniqueLeagueSlug(input: string, exceptId?: string) {
  const base = slugify(input) || "league";
  let slug = isReserved(base) ? `${base}-league` : base;
  for (let i = 2; ; i++) {
    const hit = await db.query.leagues.findFirst({ where: eq(S.leagues.slug, slug) });
    if (!hit || hit.id === exceptId) return slug;
    slug = `${base}-${i}`;
  }
}

/* ───────────── Leagues (platform admin) ───────────── */

export async function createLeague(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = str(fd, "name");
  const seasonName = str(fd, "season") || String(new Date().getFullYear());
  if (!name) return { error: "League name is required." };
  const [l] = await db
    .insert(S.leagues)
    .values({
      name,
      slug: await uniqueLeagueSlug(str(fd, "slug") || name),
      description: optStr(fd, "description"),
      city: optStr(fd, "city"),
      timezone: str(fd, "timezone") || "America/New_York",
    })
    .returning();
  const [season] = await db.insert(S.seasons).values({ leagueId: l.id, name: seasonName, slug: slugify(seasonName) || "season", status: "current" }).returning();
  const [comp] = await db.insert(S.competitions).values({ leagueId: l.id, seasonId: season.id, name: "League", slug: "league" }).returning();
  await db.insert(S.divisions).values({ leagueId: l.id, competitionId: comp.id, name: "Main" });
  // Optional: make an existing user the owner right away.
  const ownerEmail = str(fd, "ownerEmail").toLowerCase();
  if (ownerEmail) {
    const u = await db.query.users.findFirst({ where: eq(S.users.email, ownerEmail) });
    if (u) await db.insert(S.leagueMembers).values({ leagueId: l.id, userId: u.id, role: "owner" });
  }
  bust(l.id);
  redirect(`/manage/l/${l.id}/settings`);
}

export async function deleteLeague(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "leagueId");
  await db.delete(S.leagues).where(eq(S.leagues.id, id));
  bust(id);
  redirect("/manage");
}

/* ───────────── League settings & branding (owner) ───────────── */

export async function updateLeague(_: ActionState, fd: FormData): Promise<ActionState> {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return { error: "League not found." };
  const { user } = await authorize(league.id, "own");
  const name = str(fd, "name");
  if (!name) return { error: "League name is required." };
  const timezone = str(fd, "timezone") || league.timezone;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    return { error: "That time zone isn't recognized (example: America/New_York)." };
  }
  const wantedSlug = slugify(str(fd, "slug") || league.slug);
  if (isReserved(wantedSlug)) return { error: `“${wantedSlug}” is reserved. Pick another address.` };
  const clash = await db.query.leagues.findFirst({ where: and(eq(S.leagues.slug, wantedSlug), ne(S.leagues.id, league.id)) });
  if (clash) return { error: "Another league already uses that address." };
  const color = str(fd, "color");
  await db
    .update(S.leagues)
    .set({
      name,
      slug: wantedSlug,
      description: optStr(fd, "description"),
      city: optStr(fd, "city"),
      location: optStr(fd, "location"),
      timezone,
      color: HEX.test(color) ? color : league.color,
      listed: fd.get("listed") === "on",
      ...(user.role === "admin" ? { featured: fd.get("featured") === "on" } : {}),
    })
    .where(eq(S.leagues.id, league.id));
  bust(league.id);
  return { ok: wantedSlug !== league.slug ? `Saved. The league now lives at /${wantedSlug}.` : "Saved." };
}

export async function uploadLeagueImage(_: ActionState, fd: FormData): Promise<ActionState> {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return { error: "League not found." };
  await authorize(league.id, "own");
  const kind = str(fd, "kind") === "banner" ? "banner" : "logo";
  const img = await readImage(fd.get("file"));
  if (!img) return { error: "Choose an image first." };
  if ("error" in img) return { error: img.error };
  const [asset] = await db.insert(S.assets).values({ leagueId: league.id, mime: img.mime, data: img.data }).returning({ id: S.assets.id });
  const old = kind === "banner" ? league.bannerAssetId : league.logoAssetId;
  await db.update(S.leagues).set(kind === "banner" ? { bannerAssetId: asset.id } : { logoAssetId: asset.id }).where(eq(S.leagues.id, league.id));
  if (old) await db.delete(S.assets).where(and(eq(S.assets.id, old), eq(S.assets.leagueId, league.id)));
  bust(league.id);
  return { ok: kind === "banner" ? "Banner updated." : "Logo updated." };
}

export async function removeLeagueImage(fd: FormData) {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return;
  await authorize(league.id, "own");
  const kind = str(fd, "kind") === "banner" ? "banner" : "logo";
  const old = kind === "banner" ? league.bannerAssetId : league.logoAssetId;
  await db.update(S.leagues).set(kind === "banner" ? { bannerAssetId: null } : { logoAssetId: null }).where(eq(S.leagues.id, league.id));
  if (old) await db.delete(S.assets).where(and(eq(S.assets.id, old), eq(S.assets.leagueId, league.id)));
  bust(league.id);
}

/* ───────────── Staff (owner) ───────────── */

export async function addStaff(_: ActionState, fd: FormData): Promise<ActionState> {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return { error: "League not found." };
  await authorize(league.id, "own");
  const email = str(fd, "email").toLowerCase();
  const role = str(fd, "role") as LeagueRole;
  if (!email.includes("@")) return { error: "Enter a valid email." };
  if (!["owner", "manager", "scorekeeper"].includes(role)) return { error: "Pick a role." };
  let user = await db.query.users.findFirst({ where: eq(S.users.email, email) });
  let created = false;
  if (!user) {
    const name = str(fd, "name");
    const password = str(fd, "password");
    if (!name || password.length < 8) return { error: "This person has no account yet. Add their name and a temporary password (8+ characters)." };
    [user] = await db.insert(S.users).values({ email, name, passwordHash: await bcrypt.hash(password, 10) }).returning();
    created = true;
  }
  const existing = await db.query.leagueMembers.findFirst({ where: and(eq(S.leagueMembers.leagueId, league.id), eq(S.leagueMembers.userId, user.id)) });
  if (existing) await db.update(S.leagueMembers).set({ role }).where(and(eq(S.leagueMembers.leagueId, league.id), eq(S.leagueMembers.userId, user.id)));
  else await db.insert(S.leagueMembers).values({ leagueId: league.id, userId: user.id, role });
  refresh();
  return {
    ok: created
      ? `Created an account for ${user.name}. Share the email and temporary password with them privately.`
      : `${user.name} is now ${role === "owner" ? "an owner" : `a ${role}`} of ${league.name}.`,
  };
}

async function ownersLeft(leagueId: string, excludingUserId: string) {
  const owners = await db.select().from(S.leagueMembers).where(and(eq(S.leagueMembers.leagueId, leagueId), eq(S.leagueMembers.role, "owner")));
  return owners.filter((o) => o.userId !== excludingUserId).length;
}

export async function setStaffRole(fd: FormData) {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return;
  const { user: me, role: myRole } = await authorize(league.id, "own");
  const userId = str(fd, "userId");
  const role = str(fd, "role") as LeagueRole;
  if (!["owner", "manager", "scorekeeper"].includes(role)) return;
  // An owner can't demote themselves if they're the last owner (admins can always fix things).
  if (role !== "owner" && myRole !== "admin" && userId === me.id && (await ownersLeft(league.id, me.id)) === 0) return;
  await db.update(S.leagueMembers).set({ role }).where(and(eq(S.leagueMembers.leagueId, league.id), eq(S.leagueMembers.userId, userId)));
  refresh();
}

export async function removeStaff(fd: FormData) {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return;
  const { role: myRole } = await authorize(league.id, "own");
  const userId = str(fd, "userId");
  const target = await db.query.leagueMembers.findFirst({ where: and(eq(S.leagueMembers.leagueId, league.id), eq(S.leagueMembers.userId, userId)) });
  if (!target) return;
  if (target.role === "owner" && myRole !== "admin" && (await ownersLeft(league.id, userId)) === 0) return;
  await db.delete(S.leagueMembers).where(and(eq(S.leagueMembers.leagueId, league.id), eq(S.leagueMembers.userId, userId)));
  refresh();
}

/* ───────────── Seasons, competitions, divisions (manager) ───────────── */

export async function createSeason(_: ActionState, fd: FormData): Promise<ActionState> {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return { error: "League not found." };
  await authorize(league.id, "manage");
  const name = str(fd, "name");
  if (!name) return { error: "Name the season (for example 2027 or Spring 2027)." };
  const all = await db.select().from(S.seasons).where(eq(S.seasons.leagueId, league.id));
  let slug = slugify(name) || "season";
  if (all.some((s) => s.slug === slug)) slug = `${slug}-${all.length + 1}`;
  const makeCurrent = fd.get("makeCurrent") === "on";
  const [season] = await db
    .insert(S.seasons)
    .values({ leagueId: league.id, name, slug, status: makeCurrent ? "current" : "upcoming", sort: Math.max(0, ...all.map((s) => s.sort)) + 1 })
    .returning();
  if (makeCurrent) {
    await db.update(S.seasons).set({ status: "archived" }).where(and(eq(S.seasons.leagueId, league.id), ne(S.seasons.id, season.id), eq(S.seasons.status, "current")));
  }

  // Copy structure (competitions, divisions, team placements, rosters) from an earlier season.
  const fromId = str(fd, "copyFrom");
  const from = fromId ? all.find((s) => s.id === fromId) : undefined;
  if (from) {
    const comps = await db.select().from(S.competitions).where(eq(S.competitions.seasonId, from.id));
    for (const c of comps) {
      const [nc] = await db
        .insert(S.competitions)
        .values({ leagueId: league.id, seasonId: season.id, name: c.name, slug: c.slug, type: c.type, pointsWin: c.pointsWin, pointsDraw: c.pointsDraw, playoffSpots: c.playoffSpots, sort: c.sort })
        .returning();
      const divs = await db.select().from(S.divisions).where(eq(S.divisions.competitionId, c.id));
      for (const d of divs) {
        const [nd] = await db.insert(S.divisions).values({ leagueId: league.id, competitionId: nc.id, name: d.name, sort: d.sort }).returning();
        const ents = await db.select().from(S.teamEntries).where(eq(S.teamEntries.divisionId, d.id));
        if (ents.length) await db.insert(S.teamEntries).values(ents.map((e) => ({ leagueId: league.id, seasonId: season.id, divisionId: nd.id, teamId: e.teamId })));
      }
    }
    if (fd.get("copyRosters") === "on") {
      const ps = await db.select().from(S.players).where(eq(S.players.seasonId, from.id));
      if (ps.length) await db.insert(S.players).values(ps.map((p) => ({ leagueId: league.id, seasonId: season.id, teamId: p.teamId, name: p.name, number: p.number, position: p.position })));
    }
  } else {
    const [nc] = await db.insert(S.competitions).values({ leagueId: league.id, seasonId: season.id, name: "League", slug: "league" }).returning();
    await db.insert(S.divisions).values({ leagueId: league.id, competitionId: nc.id, name: "Main" });
  }
  bust(league.id);
  redirect(`/manage/l/${league.id}/seasons?season=${season.id}`);
}

export async function updateSeason(_: ActionState, fd: FormData): Promise<ActionState> {
  const season = await row(S.seasons, str(fd, "seasonId"));
  if (!season) return { error: "Season not found." };
  await authorize(season.leagueId, "manage");
  const status = str(fd, "status") as "upcoming" | "current" | "archived";
  if (!["upcoming", "current", "archived"].includes(status)) return { error: "Pick a status." };
  const name = str(fd, "name") || season.name;
  await db.update(S.seasons).set({ name, status }).where(eq(S.seasons.id, season.id));
  if (status === "current") {
    await db.update(S.seasons).set({ status: "archived" }).where(and(eq(S.seasons.leagueId, season.leagueId), ne(S.seasons.id, season.id), eq(S.seasons.status, "current")));
  }
  bust(season.leagueId);
  return { ok: "Season saved." };
}

export async function deleteSeason(fd: FormData) {
  const season = await row(S.seasons, str(fd, "seasonId"));
  if (!season) return;
  await authorize(season.leagueId, "own");
  await db.delete(S.seasons).where(eq(S.seasons.id, season.id));
  bust(season.leagueId);
  redirect(`/manage/l/${season.leagueId}/seasons`);
}

export async function createCompetition(_: ActionState, fd: FormData): Promise<ActionState> {
  const season = await row(S.seasons, str(fd, "seasonId"));
  if (!season) return { error: "Season not found." };
  await authorize(season.leagueId, "manage");
  const name = str(fd, "name");
  if (!name) return { error: "Name the competition (for example Cup or Playoffs)." };
  const comps = await db.select().from(S.competitions).where(eq(S.competitions.seasonId, season.id));
  let slug = slugify(name) || "competition";
  if (comps.some((c) => c.slug === slug)) slug = `${slug}-${comps.length + 1}`;
  const [c] = await db
    .insert(S.competitions)
    .values({ leagueId: season.leagueId, seasonId: season.id, name, slug, type: str(fd, "type") === "cup" ? "cup" : "league", sort: comps.length })
    .returning();
  await db.insert(S.divisions).values({ leagueId: season.leagueId, competitionId: c.id, name: str(fd, "division") || "Main" });
  bust(season.leagueId);
  return { ok: `${name} added.` };
}

export async function updateCompetition(_: ActionState, fd: FormData): Promise<ActionState> {
  const c = await row(S.competitions, str(fd, "competitionId"));
  if (!c) return { error: "Competition not found." };
  await authorize(c.leagueId, "manage");
  await db
    .update(S.competitions)
    .set({
      name: str(fd, "name") || c.name,
      pointsWin: int(fd, "pointsWin") ?? c.pointsWin,
      pointsDraw: int(fd, "pointsDraw") ?? c.pointsDraw,
      playoffSpots: Math.max(0, int(fd, "playoffSpots") ?? c.playoffSpots),
    })
    .where(eq(S.competitions.id, c.id));
  bust(c.leagueId);
  return { ok: "Saved." };
}

export async function deleteCompetition(fd: FormData) {
  const c = await row(S.competitions, str(fd, "competitionId"));
  if (!c) return;
  await authorize(c.leagueId, "manage");
  const siblings = await db.select().from(S.competitions).where(eq(S.competitions.seasonId, c.seasonId));
  if (siblings.length < 2) return; // a season always keeps one competition
  await db.delete(S.competitions).where(eq(S.competitions.id, c.id));
  bust(c.leagueId);
}

export async function createDivision(_: ActionState, fd: FormData): Promise<ActionState> {
  const c = await row(S.competitions, str(fd, "competitionId"));
  if (!c) return { error: "Competition not found." };
  await authorize(c.leagueId, "manage");
  const name = str(fd, "name");
  if (!name) return { error: "Name the division." };
  const n = (await db.select().from(S.divisions).where(eq(S.divisions.competitionId, c.id))).length;
  await db.insert(S.divisions).values({ leagueId: c.leagueId, competitionId: c.id, name, sort: n });
  bust(c.leagueId);
  return { ok: `${name} added.` };
}

export async function renameDivision(fd: FormData) {
  const d = await row(S.divisions, str(fd, "divisionId"));
  if (!d) return;
  await authorize(d.leagueId, "manage");
  const name = str(fd, "name");
  if (name) await db.update(S.divisions).set({ name }).where(eq(S.divisions.id, d.id));
  bust(d.leagueId);
}

export async function deleteDivision(fd: FormData) {
  const d = await row(S.divisions, str(fd, "divisionId"));
  if (!d) return;
  await authorize(d.leagueId, "manage");
  const siblings = await db.select().from(S.divisions).where(eq(S.divisions.competitionId, d.competitionId));
  if (siblings.length < 2) return;
  await db.delete(S.matches).where(eq(S.matches.divisionId, d.id));
  await db.delete(S.divisions).where(eq(S.divisions.id, d.id));
  bust(d.leagueId);
}

/* ───────────── Teams & players (manager) ───────────── */

export async function createTeam(_: ActionState, fd: FormData): Promise<ActionState> {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return { error: "League not found." };
  await authorize(league.id, "manage");
  const name = str(fd, "name");
  if (!name) return { error: "Team name is required." };
  const shortName = (str(fd, "shortName") || name.replace(/[^A-Za-z]/g, "").slice(0, 3)).toUpperCase().slice(0, 4);
  const color = str(fd, "color");
  const color2 = str(fd, "color2");
  const existing = await db.select({ slug: S.teams.slug }).from(S.teams).where(eq(S.teams.leagueId, league.id));
  let slug = slugify(name) || "team";
  if (existing.some((t) => t.slug === slug)) slug = `${slug}-${existing.length + 1}`;
  const [team] = await db
    .insert(S.teams)
    .values({ leagueId: league.id, name, shortName, slug, color: HEX.test(color) ? color : "#111111", color2: HEX.test(color2) ? color2 : "#ffffff", coach: optStr(fd, "coach") })
    .returning();
  const divisionId = str(fd, "divisionId");
  if (divisionId) {
    const d = await row(S.divisions, divisionId);
    const c = d && (await row(S.competitions, d.competitionId));
    if (d && c && d.leagueId === league.id) await db.insert(S.teamEntries).values({ leagueId: league.id, seasonId: c.seasonId, divisionId: d.id, teamId: team.id });
  }
  bust(league.id);
  return { ok: `${name} added.` };
}

export async function updateTeam(_: ActionState, fd: FormData): Promise<ActionState> {
  const team = await row(S.teams, str(fd, "teamId"));
  if (!team) return { error: "Team not found." };
  await authorize(team.leagueId, "manage");
  const name = str(fd, "name");
  if (!name) return { error: "Team name is required." };
  const color = str(fd, "color");
  const color2 = str(fd, "color2");
  const img = await readImage(fd.get("logo"));
  if (img && "error" in img) return { error: img.error };
  let logoAssetId = team.logoAssetId;
  if (img) {
    const [a] = await db.insert(S.assets).values({ leagueId: team.leagueId, mime: img.mime, data: img.data }).returning({ id: S.assets.id });
    if (team.logoAssetId) await db.delete(S.assets).where(and(eq(S.assets.id, team.logoAssetId), eq(S.assets.leagueId, team.leagueId)));
    logoAssetId = a.id;
  }
  if (fd.get("removeLogo") === "on" && team.logoAssetId) {
    await db.delete(S.assets).where(and(eq(S.assets.id, team.logoAssetId), eq(S.assets.leagueId, team.leagueId)));
    logoAssetId = null;
  }
  await db
    .update(S.teams)
    .set({
      name,
      shortName: (str(fd, "shortName") || team.shortName).toUpperCase().slice(0, 4),
      color: HEX.test(color) ? color : team.color,
      color2: HEX.test(color2) ? color2 : team.color2,
      coach: optStr(fd, "coach"),
      logoAssetId,
    })
    .where(eq(S.teams.id, team.id));
  bust(team.leagueId);
  return { ok: "Team saved." };
}

export async function deleteTeam(fd: FormData) {
  const team = await row(S.teams, str(fd, "teamId"));
  if (!team) return;
  await authorize(team.leagueId, "manage");
  await db.delete(S.teams).where(eq(S.teams.id, team.id));
  bust(team.leagueId);
  redirect(`/manage/l/${team.leagueId}/teams`);
}

/** Put a team in a division for a season, move it, or take it out (divisionId empty). */
export async function setTeamDivision(fd: FormData) {
  const team = await row(S.teams, str(fd, "teamId"));
  const season = await row(S.seasons, str(fd, "seasonId"));
  if (!team || !season || team.leagueId !== season.leagueId) return;
  await authorize(team.leagueId, "manage");
  await db.delete(S.teamEntries).where(and(eq(S.teamEntries.teamId, team.id), eq(S.teamEntries.seasonId, season.id)));
  const divisionId = str(fd, "divisionId");
  if (divisionId) {
    const d = await row(S.divisions, divisionId);
    const c = d && (await row(S.competitions, d.competitionId));
    if (d && c && d.leagueId === team.leagueId && c.seasonId === season.id)
      await db.insert(S.teamEntries).values({ leagueId: team.leagueId, seasonId: season.id, divisionId: d.id, teamId: team.id });
  }
  bust(team.leagueId);
}

export async function addPlayers(_: ActionState, fd: FormData): Promise<ActionState> {
  const team = await row(S.teams, str(fd, "teamId"));
  const season = await row(S.seasons, str(fd, "seasonId"));
  if (!team || !season || team.leagueId !== season.leagueId) return { error: "Team not found." };
  await authorize(team.leagueId, "manage");
  // One player per line: "10 Leo Silva FW" / "Leo Silva" / "7, Ana Ruiz, MF"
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
    return { leagueId: team.leagueId, seasonId: season.id, teamId: team.id, name: text.trim(), number, position };
  });
  await db.insert(S.players).values(rows.filter((r) => r.name));
  bust(team.leagueId);
  return { ok: `Added ${rows.length} player${rows.length > 1 ? "s" : ""}.` };
}

export async function updatePlayer(fd: FormData) {
  const p = await row(S.players, str(fd, "playerId"));
  if (!p) return;
  await authorize(p.leagueId, "manage");
  const pos = str(fd, "position");
  await db
    .update(S.players)
    .set({ name: str(fd, "name") || p.name, number: int(fd, "number"), position: (["GK", "DF", "MF", "FW"].includes(pos) ? pos : null) as "GK" | "DF" | "MF" | "FW" | null })
    .where(eq(S.players.id, p.id));
  bust(p.leagueId);
}

/** Upload or remove a player's headshot. */
export async function setPlayerPhoto(fd: FormData) {
  const p = await row(S.players, str(fd, "playerId"));
  if (!p) return;
  await authorize(p.leagueId, "manage");
  const remove = fd.get("remove") === "on";
  const img = remove ? null : await readImage(fd.get("photo"));
  if (img && "error" in img) return;
  if (!remove && !img) return;
  let photoAssetId: string | null = null;
  if (img) {
    const [a] = await db.insert(S.assets).values({ leagueId: p.leagueId, mime: img.mime, data: img.data }).returning({ id: S.assets.id });
    photoAssetId = a.id;
  }
  await db.update(S.players).set({ photoAssetId }).where(eq(S.players.id, p.id));
  // Demo photos can be shared by several players, so only delete an asset nobody else uses.
  if (p.photoAssetId) {
    const others = await db.select({ id: S.players.id }).from(S.players).where(eq(S.players.photoAssetId, p.photoAssetId)).limit(1);
    if (!others.length) await db.delete(S.assets).where(and(eq(S.assets.id, p.photoAssetId), eq(S.assets.leagueId, p.leagueId)));
  }
  bust(p.leagueId);
}

export async function deletePlayer(fd: FormData) {
  const p = await row(S.players, str(fd, "playerId"));
  if (!p) return;
  await authorize(p.leagueId, "manage");
  await db.delete(S.players).where(eq(S.players.id, p.id));
  bust(p.leagueId);
}

/* ───────────── Schedule (manager) ───────────── */

export async function generateSchedule(_: ActionState, fd: FormData): Promise<ActionState> {
  const d = await row(S.divisions, str(fd, "divisionId"));
  if (!d) return { error: "Pick a division." };
  await authorize(d.leagueId, "manage");
  const comp = (await row(S.competitions, d.competitionId))!;
  const league = (await row(S.leagues, d.leagueId))!;
  const entries = await db.select().from(S.teamEntries).where(eq(S.teamEntries.divisionId, d.id));
  const ts = entries.length ? await db.select().from(S.teams).where(inArray(S.teams.id, entries.map((e) => e.teamId))) : [];
  if (ts.length < 2) return { error: "This division needs at least two teams. Add them on the Teams page." };
  const firstDate = str(fd, "firstDate");
  const times = str(fd, "times").split(",").map((t) => t.trim()).filter((t) => /^\d{1,2}:\d{2}$/.test(t));
  const venues = str(fd, "venues").split(",").map((v) => v.trim()).filter(Boolean);
  const daysBetween = Math.max(1, int(fd, "daysBetween") ?? 7);
  const doubleRound = fd.get("doubleRound") === "on";
  const replace = fd.get("replace") === "on";
  if (!firstDate) return { error: "Pick the date of the first matchday." };
  if (!times.length) times.push("10:00");

  const existing = await db.select().from(S.matches).where(eq(S.matches.divisionId, d.id));
  if (existing.length && !replace) return { error: "This division already has matches. Tick “Replace unplayed matches” to rebuild it." };
  const unplayed = existing.filter((m) => m.status === "scheduled" || m.status === "postponed").map((m) => m.id);
  if (unplayed.length) await db.delete(S.matches).where(inArray(S.matches.id, unplayed));
  const roundOffset = existing.filter((m) => !unplayed.includes(m.id)).reduce((mx, r) => Math.max(mx, r.round), 0);

  const rounds = roundRobin(ts, doubleRound);
  const rows: (typeof S.matches.$inferInsert)[] = [];
  const [y, mo, day] = firstDate.split("-").map(Number);
  rounds.forEach((pairs, r) => {
    const dayStr = new Date(Date.UTC(y, mo - 1, day + r * daysBetween)).toISOString().slice(0, 10);
    pairs.forEach(([home, away], i) => {
      const slot = Math.floor(i / Math.max(1, venues.length || 1));
      const time = times[slot % times.length];
      rows.push({
        leagueId: d.leagueId,
        seasonId: comp.seasonId,
        competitionId: comp.id,
        divisionId: d.id,
        round: roundOffset + r + 1,
        homeTeamId: home.id,
        awayTeamId: away.id,
        kickoff: fromLocalInput(`${dayStr}T${time.padStart(5, "0")}`, league.timezone),
        venue: venues.length ? venues[i % venues.length] : null,
      });
    });
  });
  if (rows.length) await db.insert(S.matches).values(rows);
  bust(d.leagueId);
  return { ok: `Created ${rows.length} matches across ${rounds.length} matchdays.` };
}

export async function createMatch(_: ActionState, fd: FormData): Promise<ActionState> {
  const d = await row(S.divisions, str(fd, "divisionId"));
  if (!d) return { error: "Pick a division." };
  await authorize(d.leagueId, "manage");
  const comp = (await row(S.competitions, d.competitionId))!;
  const league = (await row(S.leagues, d.leagueId))!;
  const home = await row(S.teams, str(fd, "homeTeamId"));
  const away = await row(S.teams, str(fd, "awayTeamId"));
  if (!home || !away || home.id === away.id) return { error: "Pick two different teams." };
  if (home.leagueId !== d.leagueId || away.leagueId !== d.leagueId) return { error: "Both teams must belong to this league." };
  await db.insert(S.matches).values({
    leagueId: d.leagueId,
    seasonId: comp.seasonId,
    competitionId: comp.id,
    divisionId: d.id,
    homeTeamId: home.id,
    awayTeamId: away.id,
    round: int(fd, "round") ?? 1,
    kickoff: fromLocalInput(str(fd, "kickoff"), league.timezone),
    venue: optStr(fd, "venue"),
  });
  bust(d.leagueId);
  return { ok: "Match added." };
}

export async function updateMatch(_: ActionState, fd: FormData): Promise<ActionState> {
  const m = await row(S.matches, str(fd, "matchId"));
  if (!m) return { error: "Match not found." };
  await authorize(m.leagueId, "manage");
  const league = (await row(S.leagues, m.leagueId))!;
  const status = str(fd, "status") as "scheduled" | "live" | "finished" | "postponed";
  if (!["scheduled", "live", "finished", "postponed"].includes(status)) return { error: "Invalid status." };
  const hs = int(fd, "homeScore");
  const as = int(fd, "awayScore");
  if ((status === "finished" || status === "live") && (hs == null || as == null)) return { error: "Enter both scores." };
  const clear = status === "scheduled" || status === "postponed";
  await db
    .update(S.matches)
    .set({
      status,
      homeScore: clear ? null : hs,
      awayScore: clear ? null : as,
      kickoff: fromLocalInput(str(fd, "kickoff"), league.timezone),
      venue: optStr(fd, "venue"),
      round: int(fd, "round") ?? m.round,
      notes: optStr(fd, "notes"),
    })
    .where(eq(S.matches.id, m.id));
  bust(m.leagueId);
  return { ok: status === "finished" ? "Final score saved. The table is updated." : "Match saved." };
}

export async function deleteMatch(fd: FormData) {
  const m = await row(S.matches, str(fd, "matchId"));
  if (!m) return;
  await authorize(m.leagueId, "manage");
  await db.delete(S.matches).where(eq(S.matches.id, m.id));
  bust(m.leagueId);
  redirect(`/manage/l/${m.leagueId}?season=${m.seasonId}`);
}

/* ───────────── Match day scoring (scorekeeper) ───────────── */

export async function addEvent(_: ActionState, fd: FormData): Promise<ActionState> {
  const m = await row(S.matches, str(fd, "matchId"));
  if (!m) return { error: "Match not found." };
  await authorize(m.leagueId, "score");
  const type = str(fd, "type") as "goal" | "penalty" | "own_goal" | "yellow" | "red";
  if (!["goal", "penalty", "own_goal", "yellow", "red"].includes(type)) return { error: "Pick an event type." };
  const playerId = optStr(fd, "playerId");
  let teamId = str(fd, "teamId");
  if (playerId) {
    const p = await row(S.players, playerId);
    if (!p || p.leagueId !== m.leagueId || (p.teamId !== m.homeTeamId && p.teamId !== m.awayTeamId)) return { error: "That player isn't in this match." };
    teamId = p.teamId;
  }
  if (teamId !== m.homeTeamId && teamId !== m.awayTeamId) return { error: "Pick a team." };
  // An own goal counts for the opponent: record the team it counts for.
  const creditTeam = type === "own_goal" ? (teamId === m.homeTeamId ? m.awayTeamId : m.homeTeamId) : teamId;
  // Assists only count on regular goals, and only from a teammate of the scorer.
  let assistPlayerId = type === "goal" ? optStr(fd, "assistPlayerId") : null;
  if (assistPlayerId) {
    const a = await row(S.players, assistPlayerId);
    if (!a || a.leagueId !== m.leagueId || a.teamId !== teamId || a.id === playerId) assistPlayerId = null;
  }
  await db.insert(S.matchEvents).values({ leagueId: m.leagueId, matchId: m.id, teamId: creditTeam, playerId, assistPlayerId, type, minute: int(fd, "minute") });
  if (fd.get("syncScore") === "on" && (type === "goal" || type === "penalty" || type === "own_goal")) {
    const isHome = creditTeam === m.homeTeamId;
    await db
      .update(S.matches)
      .set({ status: m.status === "scheduled" ? "live" : m.status, homeScore: (m.homeScore ?? 0) + (isHome ? 1 : 0), awayScore: (m.awayScore ?? 0) + (isHome ? 0 : 1) })
      .where(eq(S.matches.id, m.id));
  }
  bust(m.leagueId);
  return { ok: "Event added." };
}

export async function deleteEvent(fd: FormData) {
  const ev = await row(S.matchEvents, str(fd, "eventId"));
  if (!ev) return;
  await authorize(ev.leagueId, "score");
  await db.delete(S.matchEvents).where(eq(S.matchEvents.id, ev.id));
  bust(ev.leagueId);
}

export async function bumpScore(fd: FormData) {
  const m = await row(S.matches, str(fd, "matchId"));
  if (!m) return;
  await authorize(m.leagueId, "score");
  const side = str(fd, "side");
  const delta = str(fd, "delta") === "-1" ? -1 : 1;
  const hs = Math.max(0, (m.homeScore ?? 0) + (side === "home" ? delta : 0));
  const as = Math.max(0, (m.awayScore ?? 0) + (side === "away" ? delta : 0));
  await db.update(S.matches).set({ homeScore: hs, awayScore: as, status: m.status === "scheduled" ? "live" : m.status }).where(eq(S.matches.id, m.id));
  bust(m.leagueId);
}

export async function setMatchStatus(fd: FormData) {
  const m = await row(S.matches, str(fd, "matchId"));
  if (!m) return;
  await authorize(m.leagueId, "score");
  const status = str(fd, "status") as "live" | "finished" | "scheduled";
  if (!["live", "finished", "scheduled"].includes(status)) return;
  await db
    .update(S.matches)
    .set({ status, homeScore: status === "scheduled" ? null : (m.homeScore ?? 0), awayScore: status === "scheduled" ? null : (m.awayScore ?? 0) })
    .where(eq(S.matches.id, m.id));
  bust(m.leagueId);
}

/* ───────────── News (manager) ───────────── */

export async function createNews(_: ActionState, fd: FormData): Promise<ActionState> {
  const league = await row(S.leagues, str(fd, "leagueId"));
  if (!league) return { error: "League not found." };
  await authorize(league.id, "manage");
  const title = str(fd, "title");
  const body = str(fd, "body");
  if (!title || !body) return { error: "Add a title and a message." };
  await db.insert(S.news).values({ leagueId: league.id, title, body, pinned: fd.get("pinned") === "on" });
  bust(league.id);
  return { ok: "Posted." };
}

export async function deleteNews(fd: FormData) {
  const n = await row(S.news, str(fd, "newsId"));
  if (!n) return;
  await authorize(n.leagueId, "manage");
  await db.delete(S.news).where(eq(S.news.id, n.id));
  bust(n.leagueId);
}

/* ───────────── Users (platform admin) ───────────── */

export async function createUser(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const email = str(fd, "email").toLowerCase();
  const name = str(fd, "name");
  const password = str(fd, "password");
  const platformRole = str(fd, "platformRole") === "admin" ? "admin" : "user";
  if (!email.includes("@") || !name) return { error: "Name and a valid email are required." };
  if (password.length < 8) return { error: "Temporary password must be at least 8 characters." };
  if (await db.query.users.findFirst({ where: eq(S.users.email, email) })) return { error: "A user with that email already exists." };
  const [u] = await db.insert(S.users).values({ email, name, role: platformRole, passwordHash: await bcrypt.hash(password, 10) }).returning();
  const leagueId = optStr(fd, "leagueId");
  const role = str(fd, "leagueRole") as LeagueRole;
  if (leagueId && ["owner", "manager", "scorekeeper"].includes(role)) await db.insert(S.leagueMembers).values({ leagueId, userId: u.id, role });
  refresh();
  return { ok: `${name} can now sign in with ${email}. Share the temporary password with them privately.` };
}

export async function setPlatformRole(fd: FormData) {
  const me = await requireAdmin();
  const id = str(fd, "userId");
  const role = str(fd, "role") === "admin" ? "admin" : "user";
  if (id === me.id) return;
  await db.update(S.users).set({ role }).where(eq(S.users.id, id));
  refresh();
}

export async function setMembership(fd: FormData) {
  await requireAdmin();
  const userId = str(fd, "userId");
  const leagueId = str(fd, "leagueId");
  const role = str(fd, "role");
  const where = and(eq(S.leagueMembers.userId, userId), eq(S.leagueMembers.leagueId, leagueId));
  await db.delete(S.leagueMembers).where(where);
  if (["owner", "manager", "scorekeeper"].includes(role)) await db.insert(S.leagueMembers).values({ userId, leagueId, role: role as LeagueRole });
  refresh();
}

export async function resetUserPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const password = str(fd, "password");
  if (password.length < 8) return { error: "At least 8 characters." };
  await db.update(S.users).set({ passwordHash: await bcrypt.hash(password, 10) }).where(eq(S.users.id, str(fd, "userId")));
  return { ok: "Password reset." };
}

export async function deleteUser(fd: FormData) {
  const me = await requireAdmin();
  const id = str(fd, "userId");
  if (id === me.id) return;
  await db.delete(S.users).where(eq(S.users.id, id));
  refresh();
}

