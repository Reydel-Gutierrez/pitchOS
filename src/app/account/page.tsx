import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getLeagueBundle, getLeagues } from "@/lib/data";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { TeamCrest } from "@/components/TeamCrest";
import { MatchCard } from "@/components/MatchCard";
import { splitMatches, teamMap } from "@/lib/stats";
import { changePassword, logout, setFavoriteTeam } from "../login/actions";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-12 md:px-12">
      <Suspense fallback={<div className="h-40 animate-pulse bg-mist" />}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const user = await requireUser();
  const leagues = await getLeagues();
  const bundles = (await Promise.all(leagues.map((l) => getLeagueBundle(l.slug)))).filter((b) => b !== null);
  const fav = bundles.flatMap((b) => b.teams.map((t) => ({ t, b }))).find((x) => x.t.id === user.favoriteTeamId);

  return (
    <div className="space-y-12">
      <div>
        <p className="text-steel">Signed in as {user.email}</p>
        <h1 className="display mt-2 text-5xl">Hi, {user.name.split(" ")[0]}</h1>
        {user.role !== "fan" && (
          <Link href="/manage" className="btn-primary mt-6">
            Go to league management
          </Link>
        )}
      </div>

      {fav && (() => {
        const tm = teamMap(fav.b);
        const mine = fav.b.matches.filter((m) => m.homeTeamId === fav.t.id || m.awayTeamId === fav.t.id);
        const { live, upcoming, results } = splitMatches(mine);
        const show = [...live, ...upcoming.slice(0, 1), ...results.slice(0, 1)];
        return (
          <section>
            <div className="mb-4 flex items-center gap-3">
              <TeamCrest team={fav.t} size={36} />
              <h2 className="text-2xl font-medium tracking-tight">{fav.t.name}</h2>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {show.map((m) => (
                <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={fav.b.league.timezone} highlightTeamId={fav.t.id} />
              ))}
            </div>
          </section>
        );
      })()}

      <section className="border-t border-obsidian pt-6">
        <h2 className="text-xl font-medium">My team</h2>
        <ActionForm action={setFavoriteTeam} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <select name="teamId" defaultValue={user.favoriteTeamId ?? ""} className="input sm:flex-1">
            <option value="">No favorite team</option>
            {bundles.map((b) => (
              <optgroup key={b.league.id} label={b.league.name}>
                {b.teams.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <SubmitButton>Save</SubmitButton>
        </ActionForm>
      </section>

      <section className="border-t border-obsidian pt-6">
        <h2 className="text-xl font-medium">Change password</h2>
        <ActionForm action={changePassword} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]" resetOnSuccess>
          <input className="input" name="current" type="password" placeholder="Current password" autoComplete="current-password" required />
          <input className="input" name="next" type="password" placeholder="New password" autoComplete="new-password" minLength={8} required />
          <SubmitButton>Update</SubmitButton>
        </ActionForm>
      </section>

      <form action={logout} className="border-t border-concrete pt-6">
        <button className="btn-ghost">Sign out</button>
      </form>
    </div>
  );
}
