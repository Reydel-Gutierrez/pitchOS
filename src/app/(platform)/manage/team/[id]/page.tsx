import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { loadManagedTeam } from "@/lib/manage-data";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/ActionForm";
import { TeamCrest } from "@/components/TeamCrest";
import { ManageSeasonBar } from "@/components/ManageSeasonBar";
import { addPlayers, deletePlayer, deleteTeam, setPlayerPhoto, updatePlayer, updateTeam } from "../../actions";
import { PlayerPhoto } from "@/components/PlayerPhoto";
import { PhotoUpload } from "@/components/PhotoUpload";

export default async function ManageTeam({ params, searchParams }: PageProps<"/manage/team/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { league, team, seasons, season, players } = await loadManagedTeam(id, typeof sp.season === "string" ? sp.season : undefined);
  return (
    <div className="space-y-12">
      <div>
        <Link href={`/manage/l/${league.id}/teams${season ? `?season=${season.id}` : ""}`} className="inline-flex items-center gap-2 text-sm text-steel hover:text-obsidian">
          <ArrowLeft className="size-4" /> {league.name} teams
        </Link>
        <div className="mt-4 flex items-center gap-4">
          <TeamCrest team={team} size={64} />
          <h1 className="display text-4xl md:text-6xl">{team.name}</h1>
        </div>
      </div>

      <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <section>
          <ManageSeasonBar seasons={seasons} season={season} base={`/manage/team/${team.id}`} />
          <h2 className="mb-4 text-2xl font-medium tracking-tight">{season ? `${season.name} squad` : "Squad"} · {players.length}</h2>
          {players.length > 0 && (
            <ul className="mb-8 border-t border-obsidian">
              {players.map((p) => (
                <li key={p.id} className="flex items-center gap-2 border-b border-concrete py-2">
                  <PlayerPhoto player={p} team={team} size={40} badge={false} />
                  <PhotoUpload action={setPlayerPhoto} playerId={p.id} label={`Upload a photo of ${p.name}`} />
                  <form action={updatePlayer} className="flex flex-1 items-center gap-2">
                    <input type="hidden" name="playerId" value={p.id} />
                    <input className="input w-16 !py-2 text-center" name="number" defaultValue={p.number ?? ""} inputMode="numeric" aria-label="Number" />
                    <input className="input min-w-0 flex-1 !py-2" name="name" defaultValue={p.name} aria-label="Name" />
                    <select className="input w-20 !py-2" name="position" defaultValue={p.position ?? ""} aria-label="Position">
                      <option value="">–</option>
                      <option>GK</option>
                      <option>DF</option>
                      <option>MF</option>
                      <option>FW</option>
                    </select>
                    <button className="btn-ghost btn-sm">Save</button>
                  </form>
                  <form action={deletePlayer}>
                    <input type="hidden" name="playerId" value={p.id} />
                    <button className="grid size-9 place-items-center rounded-full hover:bg-mist" aria-label={`Remove ${p.name}`}>
                      <X className="size-4" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          {season ? (
          <ActionForm action={addPlayers} className="bg-mist p-5" resetOnSuccess>
            <input type="hidden" name="teamId" value={team.id} />
            <input type="hidden" name="seasonId" value={season.id} />
            <label className="label" htmlFor="p-list">Add players: one per line</label>
            <textarea
              className="input min-h-40 font-mono text-sm"
              id="p-list"
              name="players"
              placeholder={"1 Ana Ruiz GK\n10 Leo Silva FW\nMarco Paz"}
            />
            <p className="mt-2 text-sm text-steel">Number and position (GK, DF, MF, FW) are optional. Paste straight from a spreadsheet.</p>
            <SubmitButton className="mt-4">Add players</SubmitButton>
          </ActionForm>
          ) : (
            <p className="text-steel">Create a season first to build a squad.</p>
          )}
        </section>

        <aside className="space-y-10">
          <section>
            <h2 className="mb-4 text-2xl font-medium tracking-tight">Team details</h2>
            <ActionForm action={updateTeam} className="space-y-4">
              <input type="hidden" name="teamId" value={team.id} />
              <div>
                <label className="label" htmlFor="et-name">Name</label>
                <input className="input" id="et-name" name="name" defaultValue={team.name} required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="et-short">Short name</label>
                  <input className="input uppercase" id="et-short" name="shortName" defaultValue={team.shortName} maxLength={4} />
                </div>
                <div>
                  <label className="label" htmlFor="et-coach">Coach</label>
                  <input className="input" id="et-coach" name="coach" defaultValue={team.coach ?? ""} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="et-c1">Main color</label>
                  <input className="h-12 w-full cursor-pointer border border-concrete bg-paper p-1" type="color" id="et-c1" name="color" defaultValue={team.color} />
                </div>
                <div>
                  <label className="label" htmlFor="et-c2">Second color</label>
                  <input className="h-12 w-full cursor-pointer border border-concrete bg-paper p-1" type="color" id="et-c2" name="color2" defaultValue={team.color2} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="et-logo">Crest / logo (PNG, JPG, WebP, up to 2 MB)</label>
                <input className="input" type="file" id="et-logo" name="logo" accept="image/png,image/jpeg,image/webp,image/gif" />
              </div>
              {team.logoAssetId && (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="removeLogo" className="size-4 accent-obsidian" /> Remove current logo (use colors instead)
                </label>
              )}
              <SubmitButton>Save team</SubmitButton>
            </ActionForm>
          </section>
          <form action={deleteTeam} className="border-t border-concrete pt-6">
            <input type="hidden" name="teamId" value={team.id} />
            <ConfirmButton message={`Delete ${team.name}? Its players and all of its matches will be removed. This can't be undone.`}>
              Delete team
            </ConfirmButton>
          </form>
        </aside>
      </div>
    </div>
  );
}
