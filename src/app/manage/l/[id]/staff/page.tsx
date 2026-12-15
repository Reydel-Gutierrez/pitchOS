import { loadManagedLeague, leagueStaff } from "@/lib/manage-data";
import { ROLE_LABEL } from "@/lib/permissions";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { EmptyState } from "@/components/SectionTitle";
import { addStaff, removeStaff, setStaffRole } from "../../../actions";

const ROLES = [
  { value: "owner", label: "Owner", hint: "Everything, including staff and branding" },
  { value: "manager", label: "Manager", hint: "Seasons, teams, schedules, results, news" },
  { value: "scorekeeper", label: "Scorekeeper", hint: "Live scores and match events only" },
] as const;

export default async function ManageStaff({ params }: PageProps<"/manage/l/[id]/staff">) {
  const { id } = await params;
  const { league, user } = await loadManagedLeague(id, "own");
  const staff = await leagueStaff(league.id);
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
      <section>
        <h2 className="mb-1 text-2xl font-medium tracking-tight">Staff · {staff.length}</h2>
        <p className="mb-4 text-sm text-steel">People here can only manage {league.name}. Platform admins can manage every league.</p>
        {staff.length ? (
          <ul className="border-t border-obsidian">
            {staff.map((s) => (
              <li key={s.userId} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-concrete py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {s.name}
                    {s.userId === user.id && <span className="text-steel"> (you)</span>}
                  </p>
                  <p className="truncate text-sm text-steel">{s.email}</p>
                </div>
                <form action={setStaffRole} className="flex items-center gap-2">
                  <input type="hidden" name="leagueId" value={league.id} />
                  <input type="hidden" name="userId" value={s.userId} />
                  <select className="input !w-auto !py-2 text-sm" name="role" defaultValue={s.role} aria-label={`Role for ${s.name}`}>
                    {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                  <button className="btn-ghost btn-sm">Save</button>
                </form>
                <form action={removeStaff}>
                  <input type="hidden" name="leagueId" value={league.id} />
                  <input type="hidden" name="userId" value={s.userId} />
                  <button className="text-sm underline underline-offset-4">Remove</button>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No staff yet">Invite an owner, manager or scorekeeper on the right.</EmptyState>
        )}
        <dl className="mt-8 grid gap-3 sm:grid-cols-3">
          {ROLES.map((r) => (
            <div key={r.value} className="bg-mist p-4">
              <dt className="font-medium">{ROLE_LABEL[r.value]}</dt>
              <dd className="mt-1 text-sm text-steel">{r.hint}</dd>
            </div>
          ))}
        </dl>
      </section>
      <aside>
        <section className="bg-mist p-5">
          <h2 className="text-xl font-medium">Add staff</h2>
          <p className="mt-1 text-sm text-steel">If they don&apos;t have an account yet, add a name and a temporary password and share it privately.</p>
          <ActionForm action={addStaff} className="mt-5 space-y-4" resetOnSuccess>
            <input type="hidden" name="leagueId" value={league.id} />
            <div>
              <label className="label" htmlFor="st-email">Email</label>
              <input className="input" type="email" id="st-email" name="email" required />
            </div>
            <div>
              <label className="label" htmlFor="st-role">Role</label>
              <select className="input" id="st-role" name="role" defaultValue="manager">
                {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="st-name">Name (new)</label>
                <input className="input" id="st-name" name="name" />
              </div>
              <div>
                <label className="label" htmlFor="st-pw">Temp password</label>
                <input className="input" id="st-pw" name="password" minLength={8} autoComplete="new-password" />
              </div>
            </div>
            <SubmitButton className="w-full">Add to {league.name}</SubmitButton>
          </ActionForm>
        </section>
      </aside>
    </div>
  );
}
