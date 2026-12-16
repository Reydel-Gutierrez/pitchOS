/**
 * Seeds demo leagues so PitchOS looks alive on first run.
 * Local-only demo logins (change or remove before going live):
 *   admin@pitchos.local   / pitchos-admin      platform admin
 *   owner@pitchos.local   / pitchos-owner      owner of Sunday Premier League
 *   manager@pitchos.local / pitchos-manager    manager of Bayside Futsal Nights
 *   scorer@pitchos.local  / pitchos-scorer     scorekeeper of Sunday Premier League
 *   fan@pitchos.local     / pitchos-fan        fan following a league and two teams
 * Override the admin with SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, schema } from "../src/db";
import { roundRobin } from "../src/lib/fixtures";

const S = schema;
let seed = 42;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
const goals = () => {
  const r = rand();
  return r < 0.22 ? 0 : r < 0.5 ? 1 : r < 0.75 ? 2 : r < 0.9 ? 3 : r < 0.97 ? 4 : 5;
};
const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const existing = await db.select().from(S.leagues).limit(1);
if (existing.length && !process.argv.includes("--force")) {
  console.log("Database already has data. Run with --force to wipe and reseed.");
  process.exit(0);
}
for (const t of [S.follows, S.matchEvents, S.matches, S.players, S.teamEntries, S.teams, S.divisions, S.competitions, S.seasons, S.news, S.assets, S.leagueMembers, S.leagues, S.users]) {
  await db.delete(t);
}

async function user(email: string, name: string, password: string, role: "admin" | "user" = "user") {
  const [u] = await db.insert(S.users).values({ email, name, role, passwordHash: await bcrypt.hash(password, 10) }).returning();
  return u;
}
const admin = await user(process.env.SEED_ADMIN_EMAIL ?? "admin@pitchos.local", "Platform Admin", process.env.SEED_ADMIN_PASSWORD ?? "pitchos-admin", "admin");
const owner = await user("owner@pitchos.local", "Olivia Owner", "pitchos-owner");
const manager = await user("manager@pitchos.local", "Sam Manager", "pitchos-manager");
const scorer = await user("scorer@pitchos.local", "Kim Scorer", "pitchos-scorer");
const fan = await user("fan@pitchos.local", "Frankie Fan", "pitchos-fan");

const menFirst = ["Leo", "Mateo", "Diego", "Andrés", "Lucas", "Kai", "Marco", "Nico", "Iván", "Rafa", "Tomás", "Bruno", "Jon", "Alex", "Gabi", "Santi", "Omar", "Elías", "Hugo", "Dani"];
const womenFirst = ["Ana", "Sofía", "Lucía", "Vale", "Mia", "Zoe", "Camila", "Isabela", "Paula", "Elena", "Carla", "Daniela", "Marta", "Julia", "Nora", "Alba", "Luna", "Gabriela", "Renata", "Irene"];
const first = menFirst;

/** AI-generated placeholder headshots (scripts/seed-assets/players), stored per league like uploads. */
const photoDir = new URL("./seed-assets/players/", import.meta.url);
const photoFiles = existsSync(photoDir) ? readdirSync(photoDir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort() : [];
async function seedPhotos(leagueId: string, women: boolean) {
  const files = photoFiles.filter((f) => f.startsWith(women ? "w-" : "m-"));
  const ids: string[] = [];
  for (const f of files) {
    const [a] = await db
      .insert(S.assets)
      .values({ leagueId, mime: f.endsWith(".png") ? "image/png" : "image/jpeg", data: readFileSync(new URL(f, photoDir)) })
      .returning({ id: S.assets.id });
    ids.push(a.id);
  }
  return ids;
}
const last = ["Silva", "Moreno", "Rivera", "Costa", "Navarro", "Ortiz", "Reyes", "Castro", "Vega", "Rojas", "Fuentes", "Méndez", "Cruz", "Herrera", "Paz", "Duarte", "Luna", "Campos", "Ibarra", "Soto"];
const positions = ["GK", "DF", "DF", "DF", "DF", "MF", "MF", "MF", "MF", "FW", "FW", "FW"] as const;

type TeamDef = readonly [string, string, string, string];
type DivisionDef = { name: string; teams: TeamDef[] };
/** Dates relative to today so the demo always has results, a live match and upcoming fixtures. */
function weeksAgo(weeks: number, hourOffset = 0) {
  const d = new Date(Date.now() - weeks * 7 * 86400000 - 30 * 60000 + hourOffset * 3600000);
  d.setUTCMinutes(0, 0, 0);
  return d.toISOString();
}

type SeasonDef = { name: string; status: "current" | "archived"; start: string; divisions: DivisionDef[]; liveNow?: boolean };
type LeagueDef = { name: string; city: string; location: string; description: string; color: string; featured?: boolean; women?: boolean; seasons: SeasonDef[] };

async function seedLeague(def: LeagueDef) {
  const [league] = await db
    .insert(S.leagues)
    .values({ slug: slugify(def.name), name: def.name, city: def.city, location: def.location, description: def.description, color: def.color, featured: !!def.featured })
    .returning();
  // Demo logo from scripts/seed-assets/<slug>.png, stored like any uploaded image.
  const logoFile = new URL(`./seed-assets/${league.slug}.png`, import.meta.url);
  if (existsSync(logoFile)) {
    const [asset] = await db.insert(S.assets).values({ leagueId: league.id, mime: "image/png", data: readFileSync(logoFile) }).returning({ id: S.assets.id });
    await db.update(S.leagues).set({ logoAssetId: asset.id }).where(eq(S.leagues.id, league.id));
  }
  const photos = await seedPhotos(league.id, !!def.women);
  let photoIdx = 0;
  const names = def.women ? womenFirst : menFirst;
  const teamBySlug = new Map<string, typeof S.teams.$inferSelect>();
  const now = Date.now();
  for (const [si, sd] of def.seasons.entries()) {
    const [season] = await db
      .insert(S.seasons)
      .values({ leagueId: league.id, name: sd.name, slug: slugify(sd.name), status: sd.status, sort: si })
      .returning();
    const [comp] = await db.insert(S.competitions).values({ leagueId: league.id, seasonId: season.id, name: "League", slug: "league", type: "league", playoffSpots: sd.divisions.length > 1 ? 2 : 4 }).returning();
    let liveSet = !sd.liveNow;
    for (const [di, dd] of sd.divisions.entries()) {
      const [division] = await db.insert(S.divisions).values({ leagueId: league.id, competitionId: comp.id, name: dd.name, sort: di }).returning();
      const squad = new Map<string, { id: string; position: string | null }[]>();
      const dTeams = [];
      for (const [name, shortName, color, color2] of dd.teams) {
        const slug = slugify(name);
        let team = teamBySlug.get(slug);
        if (!team) {
          [team] = await db.insert(S.teams).values({ leagueId: league.id, slug, name, shortName, color, color2, coach: `${pick(first)} ${pick(last)}` }).returning();
          teamBySlug.set(slug, team);
        }
        dTeams.push(team);
        await db.insert(S.teamEntries).values({ leagueId: league.id, seasonId: season.id, divisionId: division.id, teamId: team.id });
        const ps = await db
          .insert(S.players)
          .values(
            positions.map((position, i) => ({
              leagueId: league.id,
              seasonId: season.id,
              teamId: team!.id,
              name: `${pick(names)} ${pick(last)}`,
              number: i === 0 ? 1 : i + 2,
              position,
              photoAssetId: photos.length ? photos[photoIdx++ % photos.length] : null,
            })),
          )
          .returning();
        squad.set(team.id, ps);
      }
      const rounds = roundRobin(dTeams, true);
      const start = new Date(sd.start).getTime();
      for (let r = 0; r < rounds.length; r++) {
        for (let i = 0; i < rounds[r].length; i++) {
          const [home, away] = rounds[r][i];
          let kickoff = new Date(start + r * 7 * 86400000 + i * 2 * 3600000 + di * 3600000);
          const played = sd.status === "archived" || kickoff.getTime() + 2 * 3600000 < now;
          let status: "scheduled" | "finished" | "live" = played ? "finished" : "scheduled";
          if (!played && !liveSet) {
            status = "live";
            liveSet = true;
            kickoff = new Date(now - 50 * 60000);
          }
          const hs = status === "scheduled" ? null : goals();
          const as = status === "scheduled" ? null : goals();
          const [m] = await db
            .insert(S.matches)
            .values({ leagueId: league.id, seasonId: season.id, competitionId: comp.id, divisionId: division.id, round: r + 1, homeTeamId: home.id, awayTeamId: away.id, kickoff, venue: `Field ${(i % 3) + 1}`, status, homeScore: hs, awayScore: as })
            .returning();
          if (hs == null || as == null) continue;
          const evs = [];
          for (const [team, n] of [[home, hs], [away, as]] as const) {
            const outfield = squad.get(team.id)!.filter((p) => p.position !== "GK");
            const scorers = outfield.filter((p) => p.position === "FW" || p.position === "MF");
            for (let g = 0; g < n; g++) {
              const scorer = pick(rand() < 0.8 ? scorers : outfield);
              const type = rand() < 0.08 ? ("penalty" as const) : ("goal" as const);
              const helpers = outfield.filter((p) => p.id !== scorer.id);
              const assist = type === "goal" && rand() < 0.72 ? pick(helpers).id : null;
              evs.push({ leagueId: league.id, matchId: m.id, teamId: team.id, playerId: scorer.id, assistPlayerId: assist, type, minute: 1 + Math.floor(rand() * 90) });
            }
            for (let c = 0; c < Math.floor(rand() * 3); c++)
              evs.push({ leagueId: league.id, matchId: m.id, teamId: team.id, playerId: pick(outfield).id, assistPlayerId: null, type: rand() < 0.1 ? ("red" as const) : ("yellow" as const), minute: 1 + Math.floor(rand() * 90) });
          }
          if (evs.length) await db.insert(S.matchEvents).values(evs);
        }
      }
    }
  }
  return { league, teams: teamBySlug };
}

const spl = await seedLeague({
  name: "Sunday Premier League",
  city: "Miami",
  location: "Tropical Park Fields",
  description: "Twelve clubs, two divisions, one trophy. Every Sunday under the lights.",
  color: "#16a34a",
  featured: true,
  seasons: [
    {
      name: "2025–26",
      status: "archived",
      start: "2025-09-07T15:00:00Z",
      divisions: [
        {
          name: "Premier",
          teams: [
            ["Atlético Palmetto", "PAL", "#e11d48", "#ffffff"], ["Real Coral", "COR", "#f97316", "#1e293b"], ["Deportivo Brisas", "BRI", "#0ea5e9", "#ffffff"],
            ["Inter Bayside", "BAY", "#1d4ed8", "#facc15"], ["Sporting Laguna", "LAG", "#16a34a", "#ffffff"], ["Olympique Cayo", "CAY", "#7c3aed", "#f5f5f5"],
          ],
        },
      ],
    },
    {
      name: "2026–27",
      status: "current",
      start: weeksAgo(6),
      liveNow: true,
      divisions: [
        {
          name: "Premier",
          teams: [
            ["Atlético Palmetto", "PAL", "#e11d48", "#ffffff"], ["Real Coral", "COR", "#f97316", "#1e293b"], ["Deportivo Brisas", "BRI", "#0ea5e9", "#ffffff"],
            ["Inter Bayside", "BAY", "#1d4ed8", "#facc15"], ["Sporting Laguna", "LAG", "#16a34a", "#ffffff"], ["FC Mangrove", "MAN", "#065f46", "#a3e635"],
          ],
        },
        {
          name: "Championship",
          teams: [
            ["Olympique Cayo", "CAY", "#7c3aed", "#f5f5f5"], ["Unión Tropical", "TRO", "#facc15", "#111827"], ["Racing Key", "KEY", "#0f172a", "#38bdf8"],
            ["Ciudad Sol", "SOL", "#ea580c", "#fde047"], ["Marea Roja", "MAR", "#b91c1c", "#ffffff"], ["Juventud Ríos", "RIO", "#0d9488", "#ffffff"],
          ],
        },
      ],
    },
  ],
});

const bfn = await seedLeague({
  name: "Bayside Futsal Nights",
  city: "Miami",
  location: "Bayside Indoor Arena",
  description: "Fast, five-a-side futsal every Wednesday night.",
  color: "#2563eb",
  seasons: [
    {
      name: "Winter 2026",
      status: "current",
      start: weeksAgo(4, 2),
      liveNow: false,
      divisions: [
        {
          name: "Open",
          teams: [
            ["Los Halcones", "HAL", "#111827", "#f59e0b"], ["Night Owls FC", "OWL", "#4338ca", "#e0e7ff"], ["Cortadito United", "CTD", "#78350f", "#fef3c7"],
            ["Brickell Ballers", "BRK", "#be123c", "#fecdd3"], ["Little Havana SC", "LHV", "#047857", "#fef9c3"], ["Wynwood Walls", "WYN", "#db2777", "#111827"],
          ],
        },
      ],
    },
  ],
});

await seedLeague({
  name: "Westside Women's League",
  women: true,
  city: "Fort Lauderdale",
  location: "Westside Community Park",
  description: "Competitive and social women's eleven-a-side, Saturday mornings.",
  color: "#9333ea",
  seasons: [
    {
      name: "Fall 2026",
      status: "current",
      start: weeksAgo(7, 1),
      liveNow: true,
      divisions: [
        {
          name: "Division 1",
          teams: [
            ["Westside Wildcats", "WIL", "#9333ea", "#ffffff"], ["Riverbend Rovers", "RIV", "#0369a1", "#bae6fd"], ["Harbor Lights", "HAR", "#ca8a04", "#111827"],
            ["Coastal Comets", "COM", "#0891b2", "#ffffff"], ["Palm Grove FC", "PGF", "#15803d", "#dcfce7"], ["Sunset Strikers", "SUN", "#ea580c", "#ffffff"],
          ],
        },
      ],
    },
  ],
});

await db.insert(S.leagueMembers).values([
  { leagueId: spl.league.id, userId: owner.id, role: "owner" },
  { leagueId: spl.league.id, userId: scorer.id, role: "scorekeeper" },
  { leagueId: bfn.league.id, userId: manager.id, role: "manager" },
]);
await db.insert(S.follows).values([
  { userId: fan.id, kind: "league", targetId: spl.league.id },
  { userId: fan.id, kind: "team", targetId: spl.teams.get("fc-mangrove")!.id },
  { userId: fan.id, kind: "team", targetId: bfn.teams.get("night-owls-fc")!.id },
]);
await db.insert(S.news).values([
  { leagueId: spl.league.id, title: "Welcome to our new league home", body: "Fixtures, live scores, standings and stats now live in one place. Follow your team to see its matches first.", pinned: true },
  { leagueId: spl.league.id, title: "Holiday schedule", body: "No games on December 27. The second half of the season resumes January 3." },
  { leagueId: bfn.league.id, title: "New arena time", body: "Wednesday games now start at 6:30 PM." },
]);

console.log("✓ Seeded 3 demo leagues");
void admin;
