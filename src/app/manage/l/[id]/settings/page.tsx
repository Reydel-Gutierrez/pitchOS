import { loadManagedLeague } from "@/lib/manage-data";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/ActionForm";
import { deleteLeague, updateLeague } from "../../../actions";

export default async function ManageSettings({ params }: PageProps<"/manage/l/[id]/settings">) {
  const { id } = await params;
  const { league, user } = await loadManagedLeague(id);
  return (
    <div className="max-w-2xl space-y-12">
      <ActionForm action={updateLeague} className="grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="leagueId" value={league.id} />
        <div className="sm:col-span-2">
          <label className="label" htmlFor="s-name">League name</label>
          <input className="input" id="s-name" name="name" defaultValue={league.name} required />
        </div>
        <div>
          <label className="label" htmlFor="s-season">Season</label>
          <input className="input" id="s-season" name="season" defaultValue={league.season} required />
        </div>
        <div>
          <label className="label" htmlFor="s-tz">Time zone</label>
          <input className="input" id="s-tz" name="timezone" defaultValue={league.timezone} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="s-loc">Location</label>
          <input className="input" id="s-loc" name="location" defaultValue={league.location ?? ""} />
        </div>
        <div className="sm:col-span-2">
          <label className="label" htmlFor="s-desc">Description</label>
          <textarea className="input min-h-24" id="s-desc" name="description" defaultValue={league.description ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="s-pw">Points for a win</label>
          <input className="input" type="number" min={0} id="s-pw" name="pointsWin" defaultValue={league.pointsWin} />
        </div>
        <div>
          <label className="label" htmlFor="s-pd">Points for a draw</label>
          <input className="input" type="number" min={0} id="s-pd" name="pointsDraw" defaultValue={league.pointsDraw} />
        </div>
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="featured" defaultChecked={league.featured} className="size-4 accent-obsidian" /> Feature this league on the home page
        </label>
        <div>
          <SubmitButton>Save settings</SubmitButton>
        </div>
      </ActionForm>

      {user.role === "admin" && (
        <form action={deleteLeague} className="border-t border-concrete pt-6">
          <input type="hidden" name="leagueId" value={league.id} />
          <p className="mb-3 text-sm text-steel">Deleting a league removes its teams, players, matches and news.</p>
          <ConfirmButton message={`Delete ${league.name} and everything in it? This can't be undone.`}>Delete league</ConfirmButton>
        </form>
      )}
    </div>
  );
}
