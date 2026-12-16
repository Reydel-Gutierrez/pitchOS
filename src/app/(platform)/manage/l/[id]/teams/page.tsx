import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { loadManagedLeague } from "@/lib/manage-data";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { ManageSeasonBar } from "@/components/ManageSeasonBar";
import { TeamCrest } from "@/components/TeamCrest";
import { EmptyState } from "@/components/SectionTitle";
import { createTeam, setTeamDivision } from "../../../actions";

export default async function ManageTeams({ params, searchParams }: PageProps<"/manage/l/[id]/teams">) {
  const { id } = await params;
  const sp = await searchParams;
  const seasonId = typeof sp.season === "string" ? sp.season : undefined;
  const { league, seasons, season, seasonComps, seasonDivs, teams, entries } = await loadManagedLeague(id, "manage", seasonId);
  const ps = season
    ? await db.select({ teamId: schema.players.teamId }).from(schema.players).where(and(eq(schema.players.leagueId, league.id), eq(schema.players.seasonId, season.id)))
    : [];
  const divLabel = (dId: string) => {
    const d = seasonDivs.find((x) => x.id === dId)!;
    const c = seasonComps.find((x) => x.id === d.competitionId);
    return seasonComps.length > 1 || seasonDivs.length > 1 ? `${c?.name ?? ""} · ${d.name}` : d.name;
  };
  const entryOf = (teamId: string) => entries.find((e) => e.teamId === teamId);
  const inSeason = teams.filter((t) => entryOf(t.id));
  const others = teams.filter((t) => !entryOf(t.id));
  const base = `/manage/l/${league.id}/teams`;
  const seasonQ = season ? `?season=${season.id}` : "";

  const row = (t: (typeof teams)[number]) => (
    <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-concrete py-3.5">
      <Link href={`/manage/team/${t.id}${seasonQ}`} className="flex min-w-0 flex-1 items-center gap-4 hover:underline">
        <TeamCrest team={t} size={32} />
        <span className="min-w-0">
          <span className="block truncate font-medium">{t.name}</span>
          <span className="text-sm text-steel">
            {ps.filter((p) => p.teamId === t.id).length} players{t.coach ? ` · Coach ${t.coach}` : ""}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-faint" />
      </Link>
      {season && seasonDivs.length > 0 && (
        <form action={setTeamDivision} className="flex items-center gap-2">
          <input type="hidden" name="teamId" value={t.id} />
          <input type="hidden" name="seasonId" value={season.id} />
          <select className="input !w-auto !py-2 text-sm" name="divisionId" defaultValue={entryOf(t.id)?.divisionId ?? ""} aria-label={`Division for ${t.name}`}>
            <option value="">Not in {season.name}</option>
            {seasonDivs.map((d) => <option key={d.id} value={d.id}>{divLabel(d.id)}</option>)}
          </select>
          <button className="btn-ghost btn-sm">Save</button>
        </form>
      )}
    </li>
  );

  return (
    <div>
      <ManageSeasonBar seasons={seasons} season={season} base={base} />
      <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <div className="space-y-12">
          <section>
            <h2 className="mb-4 text-2xl font-medium tracking-tight">
              {season ? `${season.name} · ${inSeason.length} teams` : `${teams.length} teams`}
            </h2>
            {inSeason.length ? (
              <ul className="border-t border-obsidian">{inSeason.map(row)}</ul>
            ) : (
              <EmptyState title="No teams in this season yet">Add a new team, or put an existing club into a division below.</EmptyState>
            )}
          </section>
          {others.length > 0 && (
            <section>
              <h2 className="mb-1 text-xl font-medium">Other clubs in {league.name}</h2>
              <p className="mb-4 text-sm text-steel">Clubs from earlier seasons. Pick a division to bring them into {season?.name ?? "this season"}.</p>
              <ul className="border-t border-obsidian">{others.map(row)}</ul>
            </section>
          )}
        </div>
        <aside>
          <section className="bg-mist p-5">
            <h2 className="text-xl font-medium">Add a team</h2>
            <ActionForm action={createTeam} className="mt-5 space-y-4" resetOnSuccess>
              <input type="hidden" name="leagueId" value={league.id} />
              <div>
                <label className="label" htmlFor="t-name">Team name</label>
                <input className="input" id="t-name" name="name" required />
              </div>
              {seasonDivs.length > 0 && (
                <div>
                  <label className="label" htmlFor="t-div">Division ({season?.name})</label>
                  <select className="input" id="t-div" name="divisionId" defaultValue={seasonDivs[0].id}>
                    {seasonDivs.map((d) => <option key={d.id} value={d.id}>{divLabel(d.id)}</option>)}
                    <option value="">None for now</option>
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="t-short">Short name</label>
                  <input className="input uppercase" id="t-short" name="shortName" maxLength={4} placeholder="ABC" />
                </div>
                <div>
                  <label className="label" htmlFor="t-coach">Coach</label>
                  <input className="input" id="t-coach" name="coach" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="t-c1">Main color</label>
                  <input className="h-12 w-full cursor-pointer border border-concrete bg-paper p-1" type="color" id="t-c1" name="color" defaultValue="#1d4ed8" />
                </div>
                <div>
                  <label className="label" htmlFor="t-c2">Second color</label>
                  <input className="h-12 w-full cursor-pointer border border-concrete bg-paper p-1" type="color" id="t-c2" name="color2" defaultValue="#ffffff" />
                </div>
              </div>
              <SubmitButton className="w-full">Add team</SubmitButton>
            </ActionForm>
          </section>
        </aside>
      </div>
    </div>
  );
}
