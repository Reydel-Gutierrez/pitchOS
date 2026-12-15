/**
 * Seeds a demo league so the app looks alive on first run.
 * Local-only demo logins (change or remove before going live):
 *   admin@pitchos.local   / pitchos-admin
 *   manager@pitchos.local / pitchos-manager
 * Override with SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
 */
import bcrypt from "bcryptjs";
import { db, schema } from "../src/db";
import { roundRobin } from "../src/lib/fixtures";

const { users, leagues, leagueManagers, teams, players, matches, matchEvents, news } = schema;

let seed = 42;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
const goalsFor = () => {
  const r = rand();
  return r < 0.22 ? 0 : r < 0.5 ? 1 : r < 0.75 ? 2 : r < 0.9 ? 3 : r < 0.97 ? 4 : 5;
};

const existing = await db.select().from(leagues).limit(1);
if (existing.length && !process.argv.includes("--force")) {
  console.log("Database already has data. Run with --force to wipe and reseed.");
  process.exit(0);
}

for (const t of [matchEvents, matches, players, teams, news, leagueManagers, leagues, users]) {
  await db.delete(t);
}

const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@pitchos.local";
const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "pitchos-admin";
const [admin] = await db
  .insert(users)
  .values({ email: adminEmail, name: "League Admin", role: "admin", passwordHash: await bcrypt.hash(adminPassword, 10) })
  .returning();
const [manager] = await db
  .insert(users)
  .values({
    email: "manager@pitchos.local",
    name: "Sam Manager",
    role: "manager",
    passwordHash: await bcrypt.hash("pitchos-manager", 10),
  })
  .returning();

const [league] = await db
  .insert(leagues)
  .values({
    slug: "sunday-league",
    name: "Sunday Premier League",
    season: "2026–27",
    description: "Eight clubs, one trophy. Every Sunday under the lights.",
    location: "Central Park Fields",
    color: "#22c55e",
    featured: true,
  })
  .returning();
await db.insert(leagueManagers).values({ leagueId: league.id, userId: manager.id });

const teamDefs = [
  ["Atlético Palmetto", "PAL", "#e11d48", "#ffffff"],
  ["Real Coral", "COR", "#f97316", "#1e293b"],
  ["Deportivo Brisas", "BRI", "#0ea5e9", "#ffffff"],
  ["Inter Bayside", "BAY", "#1d4ed8", "#facc15"],
  ["Sporting Laguna", "LAG", "#16a34a", "#ffffff"],
  ["Olympique Cayo", "CAY", "#7c3aed", "#f5f5f5"],
  ["FC Mangrove", "MAN", "#065f46", "#a3e635"],
  ["Unión Tropical", "TRO", "#facc15", "#111827"],
] as const;

const first = ["Leo", "Mateo", "Diego", "Andrés", "Lucas", "Kai", "Marco", "Nico", "Iván", "Rafa", "Tomás", "Bruno", "Jon", "Alex", "Gabi", "Santi", "Omar", "Elías", "Hugo", "Dani"];
const last = ["Silva", "Moreno", "Rivera", "Costa", "Navarro", "Ortiz", "Reyes", "Castro", "Vega", "Rojas", "Fuentes", "Méndez", "Cruz", "Herrera", "Paz", "Duarte", "Luna", "Campos", "Ibarra", "Soto"];
const positions: ("GK" | "DF" | "MF" | "FW")[] = ["GK", "DF", "DF", "DF", "DF", "MF", "MF", "MF", "MF", "FW", "FW", "FW"];

const insertedTeams = [];
const squad = new Map<string, { id: string; position: string | null }[]>();
for (const [name, shortName, color, color2] of teamDefs) {
  const [team] = await db
    .insert(teams)
    .values({
      leagueId: league.id,
      name,
      shortName,
      color,
      color2,
      slug: name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
      coach: `${pick(first)} ${pick(last)}`,
    })
    .returning();
  insertedTeams.push(team);
  const ps = await db
    .insert(players)
    .values(positions.map((position, i) => ({ teamId: team.id, name: `${pick(first)} ${pick(last)}`, number: i === 0 ? 1 : i + 2, position })))
    .returning();
  squad.set(team.id, ps);
}

const rounds = roundRobin(insertedTeams, true);
// Season starts Sunday Nov 2, 2026, weekly. Today in the demo ~ round 7.
const start = new Date("2026-10-04T15:00:00Z");
const now = Date.now();
const venues = ["Field 1", "Field 2", "Field 3", "Field 4"];
let liveSet = false;
for (let r = 0; r < rounds.length; r++) {
  for (let i = 0; i < rounds[r].length; i++) {
    const [home, away] = rounds[r][i];
    const kickoff = new Date(start.getTime() + r * 7 * 86400000 + Math.floor(i / 2) * 2 * 3600000);
    const played = kickoff.getTime() + 2 * 3600000 < now;
    let status: "scheduled" | "finished" | "live" = played ? "finished" : "scheduled";
    let ko = kickoff;
    if (!played && !liveSet) {
      // Demo: the first unplayed match is happening right now.
      status = "live";
      liveSet = true;
      ko = new Date(now - 50 * 60000);
    }
    const hs = status === "scheduled" ? null : goalsFor();
    const as = status === "scheduled" ? null : goalsFor();
    const [m] = await db
      .insert(matches)
      .values({ leagueId: league.id, round: r + 1, homeTeamId: home.id, awayTeamId: away.id, kickoff: ko, venue: venues[i % venues.length], status, homeScore: hs, awayScore: as })
      .returning();
    if (hs == null || as == null) continue;
    const evs = [];
    for (const [team, n] of [[home, hs], [away, as]] as const) {
      const outfield = squad.get(team.id)!.filter((p) => p.position !== "GK");
      const scorers = outfield.filter((p) => p.position === "FW" || p.position === "MF");
      for (let g = 0; g < n; g++) {
        evs.push({ matchId: m.id, teamId: team.id, playerId: pick(rand() < 0.8 ? scorers : outfield).id, type: rand() < 0.08 ? ("penalty" as const) : ("goal" as const), minute: 1 + Math.floor(rand() * 90) });
      }
      const cards = Math.floor(rand() * 3);
      for (let c = 0; c < cards; c++) {
        evs.push({ matchId: m.id, teamId: team.id, playerId: pick(outfield).id, type: rand() < 0.1 ? ("red" as const) : ("yellow" as const), minute: 1 + Math.floor(rand() * 90) });
      }
    }
    if (evs.length) await db.insert(matchEvents).values(evs);
  }
}

await db.insert(news).values([
  { leagueId: league.id, title: "Welcome to the new league home", body: "Fixtures, live scores, standings and stats now live in one place. Bookmark it on your phone!", pinned: true },
  { leagueId: league.id, title: "Holiday schedule", body: "No games on December 27. The second half of the season resumes January 3.", pinned: false },
]);

console.log(`✓ Seeded "${league.name}" with ${insertedTeams.length} teams and ${rounds.flat().length} matches`);
console.log(`  Admin login:   ${adminEmail}`);
console.log(`  Manager login: manager@pitchos.local`);
void admin;
