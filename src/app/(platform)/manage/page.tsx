import Link from "next/link";
import { LeagueMark } from "@/components/LeagueMark";
import { and, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { staffLeagues, matchDayBuckets } from "@/lib/manage-data";
import { ROLE_LABEL } from "@/lib/permissions";
import { currentSeason } from "@/lib/data";
import { QuickScore } from "@/components/QuickScore";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { EmptyState } from "@/components/SectionTitle";
import { createLeague } from "./actions";

export default async function ManageHome() {
  const user = await requireStaff();
  const ls = await staffLeagues(user);
  const ids = ls.map((l) => l.league.id);
  const seasons = ids.length ? await db.select().from(schema.seasons).where(inArray(schema.seasons.leagueId, ids)) : [];
  const currentIds = ls.map((l) => currentSeason(seasons.filter((s) => s.leagueId === l.league.id))?.id).filter((x): x is string => !!x);
  const ms = currentIds.length ? await db.select().from(schema.matches).where(and(inArray(schema.matches.seasonId, currentIds), inArray(schema.matches.leagueId, ids))) : [];
  const ts = ids.length ? await db.select().from(schema.teams).where(inArray(schema.teams.leagueId, ids)) : [];
  const tm = new Map(ts.map((t) => [t.id, t]));
  const lm = new Map(ls.map((l) => [l.league.id, l.league]));
  const { matchDay, needsResult } = matchDayBuckets(ms);

  return (
    <div className="space-y-14">
      <div>
        <p className="text-steel">Welcome back, {user.name.split(" ")[0]}</p>
        <h1 className="display mt-2 text-5xl md:text-[76px]">Dashboard</h1>
      </div>

      <section>
        <h2 className="mb-4 text-2xl font-medium tracking-tight">Match day</h2>
        {matchDay.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {matchDay.map((m) => (
              <div key={m.id}>
                {ls.length > 1 && <p className="mb-1.5 text-sm text-steel">{lm.get(m.leagueId)!.name}</p>}
                <QuickScore match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={lm.get(m.leagueId)!.timezone} />
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="No matches today">Live and nearby matches show up here with one-tap score buttons.</EmptyState>
        )}
        {needsResult.length > 0 && (
          <p className="mt-4 border-l-2 border-live pl-3 text-sm">
            {needsResult.length} past match{needsResult.length > 1 ? "es are" : " is"} still missing a result.{" "}
            <Link href={`/manage/match/${needsResult[0].id}`} className="font-medium underline underline-offset-4">
              Enter the first one
            </Link>
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-medium tracking-tight">Your leagues</h2>
        {ls.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ls.map(({ league: l, role }) => {
              const lms = ms.filter((m) => m.leagueId === l.id);
              const done = lms.filter((m) => m.status === "finished").length;
              const season = currentSeason(seasons.filter((s) => s.leagueId === l.id));
              return (
                <Link key={l.id} href={`/manage/l/${l.id}`} className="block bg-mist p-6 transition hover:bg-concrete/70">
                  <div className="flex items-center justify-between gap-2 text-sm text-steel">
                    <span>{season ? `Season ${season.name}` : "No season"}</span>
                    <span className="rounded-full bg-paper px-2.5 py-0.5 text-xs font-medium text-obsidian">{ROLE_LABEL[role]}</span>
                  </div>
                  <LeagueMark league={l} className="mt-6 size-12" />
                  <p className="display mt-4 text-3xl">{l.name}</p>
                  <p className="mt-2 text-sm text-steel">
                    /{l.slug} · {done}/{lms.length} played{!l.listed ? " · unlisted" : ""}
                  </p>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState title="No leagues yet">{user.role === "admin" ? "Create the first one below." : "Ask a league owner to add you as staff."}</EmptyState>
        )}
      </section>

      {user.role === "admin" && (
        <section className="max-w-2xl border-t border-obsidian pt-6">
          <h2 className="text-2xl font-medium tracking-tight">New league</h2>
          <p className="mt-1 text-steel">Creates the league with a first season, a league competition and one division. You can add owners afterwards.</p>
          <ActionForm action={createLeague} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="nl-name">League name</label>
              <input className="input" id="nl-name" name="name" placeholder="Sunday Premier League" required />
            </div>
            <div>
              <label className="label" htmlFor="nl-slug">Address (optional)</label>
              <input className="input" id="nl-slug" name="slug" placeholder="sunday-league" />
            </div>
            <div>
              <label className="label" htmlFor="nl-season">First season</label>
              <input className="input" id="nl-season" name="season" placeholder="2027" />
            </div>
            <div>
              <label className="label" htmlFor="nl-city">City</label>
              <input className="input" id="nl-city" name="city" />
            </div>
            <div>
              <label className="label" htmlFor="nl-tz">Time zone</label>
              <input className="input" id="nl-tz" name="timezone" defaultValue="America/New_York" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="nl-owner">Owner&apos;s email (optional, must already have an account)</label>
              <input className="input" id="nl-owner" name="ownerEmail" type="email" />
            </div>
            <div>
              <SubmitButton>Create league</SubmitButton>
            </div>
          </ActionForm>
        </section>
      )}
    </div>
  );
}
