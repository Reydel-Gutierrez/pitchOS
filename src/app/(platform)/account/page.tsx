import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { memberships, requireUser } from "@/lib/auth";
import { currentSeason, getLeagueCards, getLeagueMeta, getSeasonData } from "@/lib/data";
import { splitMatches, teamMap } from "@/lib/stats";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { TeamCrest } from "@/components/TeamCrest";
import { MatchCard } from "@/components/MatchCard";
import { LeagueTile } from "@/components/LeagueTile";
import { FollowButton } from "@/components/FollowButton";
import { EmptyState } from "@/components/SectionTitle";
import { changePassword, logout } from "../login/actions";

export const metadata: Metadata = { title: "My PitchOS" };

export default function AccountPage() {
  return (
    <main className="mx-auto max-w-[1440px] px-5 py-12 md:px-12">
      <Suspense fallback={<div className="h-40 animate-pulse bg-mist" />}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const user = await requireUser();
  const [fs, ms] = await Promise.all([db.select().from(schema.follows).where(eq(schema.follows.userId, user.id)), memberships(user.id)]);
  const teamIds = fs.filter((f) => f.kind === "team").map((f) => f.targetId);
  const leagueIds = fs.filter((f) => f.kind === "league").map((f) => f.targetId);
  const teams = teamIds.length ? await db.select().from(schema.teams).where(inArray(schema.teams.id, teamIds)) : [];
  const cards = await getLeagueCards(true);
  const followedLeagues = cards.filter((c) => leagueIds.includes(c.id));
  const isStaff = user.role === "admin" || ms.length > 0;

  // One feed block per followed team: live, next, and last result in its league's current season.
  const feed = (
    await Promise.all(
      teams.map(async (t) => {
        const league = cards.find((c) => c.id === t.leagueId);
        if (!league) return null;
        const meta = await getLeagueMeta(league.slug);
        const season = meta && currentSeason(meta.seasons);
        if (!meta || !season) return { team: t, league, matches: [], tm: new Map() };
        const data = await getSeasonData(league.id, season.id);
        const { live, upcoming, results } = splitMatches(data.matches.filter((m) => m.homeTeamId === t.id || m.awayTeamId === t.id));
        return { team: t, league, matches: [...live, ...upcoming.slice(0, 1), ...results.slice(0, 1)], tm: teamMap(data) };
      }),
    )
  ).filter((x) => x !== null);

  return (
    <div className="space-y-16">
      <div>
        <p className="text-steel">Signed in as {user.email}</p>
        <h1 className="display mt-2 text-5xl md:text-[76px]">My PitchOS</h1>
        {isStaff && (
          <Link href="/manage" className="btn-primary mt-6">
            Go to league office
          </Link>
        )}
      </div>

      <section>
        <h2 className="mb-5 text-2xl font-medium tracking-tight">Your teams</h2>
        {feed.length ? (
          <div className="space-y-10">
            {feed.map(({ team, league, matches, tm }) => (
              <div key={team.id} className="border-t border-obsidian pt-4">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <TeamCrest team={team} size={36} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/${league.slug}/teams/${team.slug}`} className="block text-xl font-medium leading-tight hover:underline">{team.name}</Link>
                    <Link href={`/${league.slug}`} className="text-sm text-steel hover:underline">{league.name}</Link>
                  </div>
                  <FollowButton kind="team" targetId={team.id} />
                </div>
                {matches.length ? (
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {matches.map((m) => (
                      <MatchCard key={m.id} match={m} home={tm.get(m.homeTeamId)!} away={tm.get(m.awayTeamId)!} tz={league.timezone} leagueSlug={league.slug} highlightTeamId={team.id} />
                    ))}
                  </div>
                ) : (
                  <p className="text-steel">No matches this season yet.</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Follow a team">Open any team page and tap Follow. Their live scores and next match show up here.</EmptyState>
        )}
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-medium tracking-tight">Your leagues</h2>
        {followedLeagues.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {followedLeagues.map((l) => (
              <div key={l.id}>
                <LeagueTile league={l} />
                <div className="mt-2">
                  <FollowButton kind="league" targetId={l.id} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="Follow a league">
            <Link href="/" className="underline">Find leagues</Link> near you and follow them.
          </EmptyState>
        )}
      </section>

      <div className="grid max-w-3xl gap-10">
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
    </div>
  );
}
