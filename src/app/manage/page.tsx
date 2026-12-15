import Link from "next/link";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireStaff } from "@/lib/auth";
import { managedLeagues, matchDayBuckets } from "@/lib/manage-data";
import { QuickScore } from "@/components/QuickScore";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { EmptyState } from "@/components/SectionTitle";
import { createLeague } from "./actions";

export default async function ManageHome() {
  const user = await requireStaff();
  const ls = await managedLeagues(user);
  const ids = ls.map((l) => l.id);
  const ms = ids.length ? await db.select().from(schema.matches).where(inArray(schema.matches.leagueId, ids)) : [];
  const ts = ids.length ? await db.select().from(schema.teams).where(inArray(schema.teams.leagueId, ids)) : [];
  const tm = new Map(ts.map((t) => [t.id, t]));
  const lm = new Map(ls.map((l) => [l.id, l]));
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
              <QuickScore key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={lm.get(m.leagueId)!.timezone} />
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
            {ls.map((l) => {
              const lms = ms.filter((m) => m.leagueId === l.id);
              const done = lms.filter((m) => m.status === "finished").length;
              return (
                <Link key={l.id} href={`/manage/l/${l.id}`} className="block bg-mist p-6 transition hover:bg-concrete/70">
                  <p className="text-sm text-steel">Season {l.season}</p>
                  <p className="display mt-8 text-3xl">{l.name}</p>
                  <p className="mt-2 text-sm text-steel">
                    {ts.filter((t) => t.leagueId === l.id).length} teams · {done}/{lms.length} played
                  </p>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState title="No leagues assigned">Ask an admin to add you as a manager of a league.</EmptyState>
        )}
      </section>

      {user.role === "admin" && (
        <section className="max-w-2xl border-t border-obsidian pt-6">
          <h2 className="text-2xl font-medium tracking-tight">New league</h2>
          <ActionForm action={createLeague} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="nl-name">League name</label>
              <input className="input" id="nl-name" name="name" placeholder="Sunday Premier League" required />
            </div>
            <div>
              <label className="label" htmlFor="nl-season">Season</label>
              <input className="input" id="nl-season" name="season" placeholder="2027" required />
            </div>
            <div>
              <label className="label" htmlFor="nl-tz">Time zone</label>
              <input className="input" id="nl-tz" name="timezone" defaultValue="America/New_York" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="nl-loc">Location</label>
              <input className="input" id="nl-loc" name="location" placeholder="Where games are played" />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="nl-desc">Short description</label>
              <input className="input" id="nl-desc" name="description" placeholder="One line shown on the league page" />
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
