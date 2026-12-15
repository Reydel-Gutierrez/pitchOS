import { X } from "lucide-react";
import { loadManagedLeague } from "@/lib/manage-data";
import { allows, NEEDS } from "@/lib/permissions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/ActionForm";
import { ManageSeasonBar } from "@/components/ManageSeasonBar";
import {
  createCompetition,
  createDivision,
  createSeason,
  deleteCompetition,
  deleteDivision,
  deleteSeason,
  renameDivision,
  updateCompetition,
  updateSeason,
} from "../../../actions";

export default async function ManageSeasons({ params, searchParams }: PageProps<"/manage/l/[id]/seasons">) {
  const { id } = await params;
  const sp = await searchParams;
  const seasonId = typeof sp.season === "string" ? sp.season : undefined;
  const { league, role, seasons, season, seasonComps, seasonDivs, entries, matches } = await loadManagedLeague(id, "manage", seasonId);
  const isOwner = allows(role, NEEDS.own);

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

              {seasonComps.map((c) => {
                const divs = seasonDivs.filter((d) => d.competitionId === c.id);
                return (
                  <section key={c.id} className="border-t border-obsidian pt-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm text-steel">{c.type === "cup" ? "Cup" : "League"} competition</p>
                        <h3 className="text-xl font-medium">{c.name}</h3>
                      </div>
                      {seasonComps.length > 1 && (
                        <form action={deleteCompetition}>
                          <input type="hidden" name="competitionId" value={c.id} />
                          <ConfirmButton className="btn-sm" message={`Delete ${c.name}? Its divisions and matches will be removed.`}>Delete</ConfirmButton>
                        </form>
                      )}
                    </div>
                    <ActionForm action={updateCompetition} className="mt-4 grid grid-cols-2 items-end gap-3 sm:grid-cols-[1fr_90px_90px_110px_auto]">
                      <input type="hidden" name="competitionId" value={c.id} />
                      <div className="col-span-2 sm:col-span-1">
                        <label className="label" htmlFor={`c-n-${c.id}`}>Name</label>
                        <input className="input" id={`c-n-${c.id}`} name="name" defaultValue={c.name} />
                      </div>
                      <div>
                        <label className="label" htmlFor={`c-w-${c.id}`}>Win pts</label>
                        <input className="input" type="number" min={0} id={`c-w-${c.id}`} name="pointsWin" defaultValue={c.pointsWin} />
                      </div>
                      <div>
                        <label className="label" htmlFor={`c-d-${c.id}`}>Draw pts</label>
                        <input className="input" type="number" min={0} id={`c-d-${c.id}`} name="pointsDraw" defaultValue={c.pointsDraw} />
                      </div>
                      <div>
                        <label className="label" htmlFor={`c-p-${c.id}`}>Playoff line</label>
                        <input className="input" type="number" min={0} id={`c-p-${c.id}`} name="playoffSpots" defaultValue={c.playoffSpots} />
                      </div>
                      <SubmitButton variant="ghost">Save</SubmitButton>
                    </ActionForm>
                    <h4 className="mb-2 mt-6 font-medium">Divisions</h4>
                    <ul className="border-t border-concrete">
                      {divs.map((d) => (
                        <li key={d.id} className="flex items-center gap-2 border-b border-concrete py-2">
                          <form action={renameDivision} className="flex flex-1 items-center gap-2">
                            <input type="hidden" name="divisionId" value={d.id} />
                            <input className="input min-w-0 flex-1 !py-2" name="name" defaultValue={d.name} aria-label="Division name" />
                            <span className="shrink-0 text-sm text-steel">{entries.filter((e) => e.divisionId === d.id).length} teams</span>
                            <button className="btn-ghost btn-sm">Rename</button>
                          </form>
                          {divs.length > 1 && (
                            <form action={deleteDivision}>
                              <input type="hidden" name="divisionId" value={d.id} />
                              <button className="grid size-9 place-items-center rounded-full hover:bg-mist" aria-label={`Delete ${d.name}`}>
                                <X className="size-4" />
                              </button>
                            </form>
                          )}
                        </li>
                      ))}
                    </ul>
                    <ActionForm action={createDivision} className="mt-3 flex gap-2" resetOnSuccess>
                      <input type="hidden" name="competitionId" value={c.id} />
                      <input className="input !py-2" name="name" placeholder="New division, e.g. Championship" aria-label="New division name" required />
                      <SubmitButton variant="ghost" className="btn-sm shrink-0">Add division</SubmitButton>
                    </ActionForm>
                  </section>
                );
              })}

              <section className="bg-mist p-5">
                <h3 className="text-xl font-medium">Add a competition</h3>
                <p className="mt-1 text-sm text-steel">Run a cup or playoffs alongside the league in {season.name}.</p>
                <ActionForm action={createCompetition} className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_170px_auto]" resetOnSuccess>
                  <input type="hidden" name="seasonId" value={season.id} />
                  <div>
                    <label className="label" htmlFor="nc-name">Name</label>
                    <input className="input" id="nc-name" name="name" placeholder="Summer Cup" required />
                  </div>
                  <div>
                    <label className="label" htmlFor="nc-type">Type</label>
                    <select className="input" id="nc-type" name="type">
                      <option value="league">League table</option>
                      <option value="cup">Cup</option>
                    </select>
                  </div>
                  <SubmitButton>Add</SubmitButton>
                </ActionForm>
              </section>

              {isOwner && seasons.length > 1 && (
                <form action={deleteSeason} className="border-t border-concrete pt-6">
                  <input type="hidden" name="seasonId" value={season.id} />
                  <ConfirmButton message={`Delete ${season.name}, with its competitions, rosters and matches? This can't be undone.`}>Delete season</ConfirmButton>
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
                  <p className="mt-1.5 text-sm text-steel">Copies competitions, divisions and which team plays where.</p>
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
