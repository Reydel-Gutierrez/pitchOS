import { loadManagedLeague } from "@/lib/manage-data";
import { mediaUrl } from "@/lib/media";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/ActionForm";
import { deleteLeague, removeLeagueImage, updateLeague, uploadLeagueImage } from "../../../actions";

export default async function ManageSettings({ params }: PageProps<"/manage/l/[id]/settings">) {
  const { id } = await params;
  const { league, user } = await loadManagedLeague(id, "own");
  const images = [
    { kind: "logo", label: "League logo", hint: "Square works best. Shown in the header, tiles and browser tab.", id: league.logoAssetId },
    { kind: "banner", label: "Banner", hint: "Wide photo (about 2400×900). Shown behind the league header.", id: league.bannerAssetId },
  ] as const;
  return (
    <div className="grid gap-14 lg:grid-cols-[1fr_420px] lg:gap-16">
      <section>
        <h2 className="mb-4 text-2xl font-medium tracking-tight">League details</h2>
        <ActionForm action={updateLeague} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="leagueId" value={league.id} />
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-name">League name</label>
            <input className="input" id="s-name" name="name" defaultValue={league.name} required />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-slug">Public address</label>
            <div className="flex items-stretch">
              <span className="flex items-center border border-r-0 border-concrete bg-mist px-3 text-sm text-steel">pitchos.app/</span>
              <input className="input" id="s-slug" name="slug" defaultValue={league.slug} pattern="[a-z0-9-]+" required />
            </div>
            <p className="mt-1.5 text-sm text-steel">Lowercase letters, numbers and dashes. Changing it breaks old links.</p>
          </div>
          <div>
            <label className="label" htmlFor="s-city">City</label>
            <input className="input" id="s-city" name="city" defaultValue={league.city ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="s-tz">Time zone</label>
            <input className="input" id="s-tz" name="timezone" defaultValue={league.timezone} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-loc">Venue / location</label>
            <input className="input" id="s-loc" name="location" defaultValue={league.location ?? ""} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="s-desc">Description</label>
            <textarea className="input min-h-24" id="s-desc" name="description" defaultValue={league.description ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="s-color">League color</label>
            <input className="h-12 w-full cursor-pointer border border-concrete bg-paper p-1" type="color" id="s-color" name="color" defaultValue={league.color} />
            <p className="mt-1.5 text-sm text-steel">Used as a thin accent line only.</p>
          </div>
          <div className="space-y-3 self-center">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="listed" defaultChecked={league.listed} className="size-4 accent-obsidian" /> Show in PitchOS search
            </label>
            {user.role === "admin" && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="featured" defaultChecked={league.featured} className="size-4 accent-obsidian" /> Feature on the home page
              </label>
            )}
          </div>
          <div className="sm:col-span-2">
            <SubmitButton>Save settings</SubmitButton>
          </div>
        </ActionForm>
        <p className="mt-6 text-sm text-steel">Points for a win or draw are set per competition, on Seasons &amp; divisions.</p>
      </section>

      <aside className="space-y-10">
        {images.map((img) => (
          <section key={img.kind} className="bg-mist p-5">
            <h2 className="text-xl font-medium">{img.label}</h2>
            <p className="mt-1 text-sm text-steel">{img.hint}</p>
            {img.id && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mediaUrl(img.id)!} alt="" className={img.kind === "logo" ? "mt-4 size-24 bg-paper object-contain p-2" : "mt-4 aspect-[8/3] w-full object-cover"} />
            )}
            <ActionForm action={uploadLeagueImage} className="mt-4 space-y-3" resetOnSuccess>
              <input type="hidden" name="leagueId" value={league.id} />
              <input type="hidden" name="kind" value={img.kind} />
              <input className="input bg-paper" type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif" required aria-label={`Upload ${img.label}`} />
              <SubmitButton variant="ghost">Upload</SubmitButton>
            </ActionForm>
            {img.id && (
              <form action={removeLeagueImage} className="mt-3">
                <input type="hidden" name="leagueId" value={league.id} />
                <input type="hidden" name="kind" value={img.kind} />
                <button className="text-sm underline underline-offset-4">Remove</button>
              </form>
            )}
          </section>
        ))}
        {user.role === "admin" && (
          <form action={deleteLeague} className="border-t border-concrete pt-6">
            <input type="hidden" name="leagueId" value={league.id} />
            <p className="mb-3 text-sm text-steel">Deleting a league removes its seasons, teams, players, matches, images and news.</p>
            <ConfirmButton message={`Delete ${league.name} and everything in it? This can't be undone.`}>Delete league</ConfirmButton>
          </form>
        )}
      </aside>
    </div>
  );
}
