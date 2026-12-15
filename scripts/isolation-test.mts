/*
 * Data-isolation test. Run against a freshly seeded app:
 *   npm run setup && npm run build && npm start   (in another terminal)
 *   npm run test:isolation
 * Signs in as each seeded role and checks that nobody can see or change a league they don't belong to,
 * including by tampering with hidden form ids.
 */
import * as pw from "playwright";
import { createClient } from "@libsql/client";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const db = createClient({ url: process.env.DATABASE_URL ?? "file:./data/pitchos.db" });
const one = async (sql: string, args: string[] = []) => (await db.execute({ sql, args })).rows[0] as Record<string, unknown>;

const spl = await one("select id from leagues where slug = 'sunday-premier-league'");
const bay = await one("select id from leagues where slug = 'bayside-futsal-nights'");
const splMatch = await one("select id, home_score from matches where league_id = ? and status = 'finished' limit 1", [spl.id as string]);
const splTeam = await one("select id from teams where league_id = ? limit 1", [spl.id as string]);
const bayMatch = await one("select id from matches where league_id = ? limit 1", [bay.id as string]);

let failed = 0;
const check = (ok: boolean, name: string) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}`);
  if (!ok) failed++;
};

const browser = await pw.chromium.launch();

async function as(email: string | null, password: string, fn: (page: import("playwright").Page) => Promise<void>) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  if (email) {
    await page.goto(`${BASE}/login`);
    await page.fill("#email", email);
    await page.fill("#password", password);
    await Promise.all([page.waitForURL((u) => !u.pathname.startsWith("/login")), page.click("button[type=submit]")]);
  }
  await fn(page);
  await ctx.close();
}

/** Visits a URL and waits for text to stream in. */
async function sees(page: import("playwright").Page, path: string, text: string) {
  await page.goto(`${BASE}${path}`);
  return page.getByText(text, { exact: false }).first().waitFor({ timeout: 10000 }).then(() => true, () => false);
}

/** Visits a URL and reports whether the user ended up somewhere else (blocked). */
async function blocked(page: import("playwright").Page, path: string, mustNotSee: string) {
  await page.goto(`${BASE}${path}`);
  await page.waitForURL((u) => u.pathname !== path, { timeout: 8000 }).catch(() => {});
  const url = new URL(page.url());
  const text = await page.locator("main").innerText().catch(() => "");
  return url.pathname !== path && !text.includes(mustNotSee);
}

await as(null, "", async (page) => {
  await page.goto(`${BASE}/manage`);
  check(new URL(page.url()).pathname === "/login", "visitor is sent to sign in for /manage");
});

await as("manager@pitchos.local", "pitchos-manager", async (page) => {
  check(await blocked(page, `/manage/l/${spl.id}`, "Generate schedule"), "Bayside manager can't open SPL schedule");
  check(await blocked(page, `/manage/l/${spl.id}/teams`, "Add a team"), "Bayside manager can't open SPL teams");
  check(await blocked(page, `/manage/match/${splMatch.id}`, "Live score"), "Bayside manager can't open an SPL match");
  check(await blocked(page, `/manage/team/${splTeam.id}`, "Team details"), "Bayside manager can't open an SPL team");
  check(await blocked(page, `/manage/users`, "Create an account"), "manager can't open platform users");
  check(await blocked(page, `/manage/l/${bay.id}/staff`, "Add staff"), "manager (not owner) can't manage staff");
  check(await sees(page, `/manage/l/${bay.id}`, "Generate schedule"), "Bayside manager can open own schedule");

  // Tamper: point a Bayside score button at an SPL match id, then submit it.
  check(await sees(page, `/manage/match/${bayMatch.id}`, "Live score"), "Bayside manager can open own match");
  await page.evaluate((target) => {
    document.querySelectorAll<HTMLInputElement>('input[name="matchId"]').forEach((i) => (i.value = target));
  }, splMatch.id as string);
  await page.locator('button[aria-label^="Add goal for"]').first().click();
  await page.waitForTimeout(1500);
  const after = await one("select home_score from matches where id = ?", [splMatch.id as string]);
  check(after.home_score === splMatch.home_score, "tampered form can't change another league's score");

  // Control: the same button without tampering does change the manager's own match.
  const before = await one("select home_score from matches where id = ?", [bayMatch.id as string]);
  await sees(page, `/manage/match/${bayMatch.id}`, "Live score");
  await page.locator('button[aria-label^="Add goal for"]').first().click();
  await page.waitForTimeout(1500);
  const own = await one("select home_score from matches where id = ?", [bayMatch.id as string]);
  check(Number(own.home_score ?? 0) === Number(before.home_score ?? 0) + 1, "same form works on the manager's own match");
});

await as("scorer@pitchos.local", "pitchos-scorer", async (page) => {
  const ok = await sees(page, `/manage/match/${splMatch.id}`, "Live score");
  const text = await page.locator("main").innerText();
  check(ok && !text.includes("Match details"), "scorekeeper gets scoring only on own league match");
  check(await blocked(page, `/manage/l/${spl.id}/teams`, "Add a team"), "scorekeeper can't manage teams");
  check(await blocked(page, `/manage/l/${bay.id}`, "Matchday"), "scorekeeper can't open another league");
});

await as("owner@pitchos.local", "pitchos-owner", async (page) => {
  check(await sees(page, `/manage/l/${spl.id}/staff`, "Add staff"), "owner can manage own staff");
  check(await blocked(page, `/manage/l/${bay.id}/settings`, "League details"), "SPL owner can't open Bayside settings");
});

await as("fan@pitchos.local", "pitchos-fan", async (page) => {
  await page.goto(`${BASE}/manage`);
  await page.waitForURL((u) => u.pathname === "/account", { timeout: 8000 }).catch(() => {});
  check(new URL(page.url()).pathname === "/account", "fan is sent to My PitchOS, not the league office");
});

await browser.close();
console.log(failed ? `\n${failed} check(s) failed` : "\nAll isolation checks passed");
process.exit(failed ? 1 : 0);
