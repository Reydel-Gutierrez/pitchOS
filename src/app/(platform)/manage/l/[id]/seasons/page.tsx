import { loadManagedLeague } from "@/lib/manage-data";
import { allows, NEEDS } from "@/lib/permissions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/ActionForm";
import { ManageSeasonBar } from "@/components/ManageSeasonBar";
import { createSeason, deleteSeason, updateCompetition, updateSeason } from "../../../actions";

export default async function ManageSeasons({ params, searchParams }: PageProps<"/manage/l/[id]/seasons">) {
  const { id } = await params;
  const sp = await searchParams;
  const seasonId = typeof sp.season === "string" ? sp.season : undefined;
  const { league, role, seasons, season, seasonComps, entries, matches } = await loadManagedLeague(id, "manage", seasonId);
  const isOwner = allows(role, NEEDS.own);
  const table = seasonComps.find((c) => c.type === "league") ?? seasonComps[0];

  return (
    <div>
      <ManageSeasonBar seasons={seasons} season={season} base={`/manage/l/${league.id}/seasons`} />
      <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <div className="space-y-12">
          {season ? (
            <>
              <section>
                <h2 className="mb-4 text-2xl font-medium tracking-tight">{season.name}</h2>
                <ActionForm action={updateSeason} className="grid items-end gap-3 sm:grid-cols-[1fr_180px_auto]">
                  <input type="hidden" name="seasonId" value={season.id} />
                  <div>
                    <label className="label" htmlFor="ss-name">Name</label>
                    <input className="input" id="ss-name" name="name" defaultValue={season.name} />
                  </div>
                  <div>
                    <label className="label" htmlFor="ss-status">Status</label>
                    <select className="input" id="ss-status" name="status" defaultValue={season.status}>
                      <option value="upcoming">Upcoming</option>
                      <option value="current">Current</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <SubmitButton variant="ghost">Save</SubmitButton>
                </ActionForm>
                <p className="mt-2 text-sm text-steel">
                  {entries.length} teams · {matches.length} matches. Making a season current archives the previous one; archived seasons stay public as history.
                </p>
              </section>

              {table && (
                <section className="border-t border-obsidian pt-5">
                  <p className="text-sm text-steel">One table per league</p>
                  <h3 className="text-xl font-medium">Table rules</h3>
                  <ActionForm action={updateCompetition} className="mt-4 grid grid-cols-3 items-end gap-3 sm:grid-cols-[110px_110px_130px_auto]">
                    <input type="hidden" name="competitionId" value={table.id} />
                    <input type="hidden" name="name" value={table.name} />
                    <div>
                      <label className="label" htmlFor="c-w">Win pts</label>
                      <input className="input" type="number" min={0} id="c-w" name="pointsWin" defaultValue={table.pointsWin} />
                    </div>
                    <div>
                      <label className="label" htmlFor="c-d">Draw pts</label>
                      <input className="input" type="number" min={0} id="c-d" name="pointsDraw" defaultValue={table.pointsDraw} />
                    </div>
                    <div>
                      <label className="label" htmlFor="c-p">Playoff line</label>
                      <input className="input" type="number" min={0} id="c-p" name="playoffSpots" defaultValue={table.playoffSpots} />
                    </div>
                    <SubmitButton variant="ghost" className="col-span-3 sm:col-span-1">Save</SubmitButton>
                  </ActionForm>
                  <p className="mt-2 text-sm text-steel">The playoff line draws a mark under that position in the public table. Use 0 for none.</p>
                </section>
              )}

              {isOwner && seasons.length > 1 && (
                <form action={deleteSeason} className="border-t border-concrete pt-6">
                  <input type="hidden" name="seasonId" value={season.id} />
                  <ConfirmButton message={`Delete ${season.name}, with its table, rosters and matches? This can't be undone.`}>Delete season</ConfirmButton>
                </form>
              )}
            </>
          ) : (
            <p className="text-steel">No seasons yet. Create the first one.</p>
          )}
        </div>

        <aside>
          <section className="bg-mist p-5">
            <h2 className="text-xl font-medium">New season</h2>
            <p className="mt-1 text-sm text-steel">Past seasons stay online as history.</p>
            <ActionForm action={createSeason} className="mt-5 space-y-4">
              <input type="hidden" name="leagueId" value={league.id} />
              <div>
                <label className="label" htmlFor="ns-name">Name</label>
                <input className="input" id="ns-name" name="name" placeholder="2027–28" required />
              </div>
              {seasons.length > 0 && (
                <div>
                  <label className="label" htmlFor="ns-from">Copy setup from</label>
                  <select className="input" id="ns-from" name="copyFrom" defaultValue={season?.id}>
                    {seasons.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    <option value="">Start empty</option>
                  </select>
                  <p className="mt-1.5 text-sm text-steel">Copies the table rules and which teams take part.</p>
                </div>
              )}
              {seasons.length > 0 && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="copyRosters" defaultChecked className="size-4 accent-obsidian" /> Also copy player rosters
                </label>
              )}
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="makeCurrent" className="size-4 accent-obsidian" /> Make it the current season now
              </label>
              <SubmitButton className="w-full">Create season</SubmitButton>
            </ActionForm>
          </section>
        </aside>
      </div>
    </div>
  );
}
