import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/ActionForm";
import { clsx } from "clsx";
import { createUser, deleteUser, resetUserPassword, setUserRole, toggleLeagueManager } from "../actions";

export default async function UsersPage() {
  const me = await requireAdmin();
  const users = await db.select().from(schema.users).orderBy(asc(schema.users.role), asc(schema.users.name));
  const leagues = await db.select().from(schema.leagues).orderBy(asc(schema.leagues.name));
  const links = await db.select().from(schema.leagueManagers);

  return (
    <div className="space-y-12">
      <div>
        <h1 className="display text-5xl md:text-[76px]">Users &amp; roles</h1>
        <p className="mt-3 max-w-2xl text-steel">
          Admins manage everything. Managers run the leagues they&apos;re assigned to. Fans can sign in to follow a team. Visitors never need an account.
        </p>
      </div>

      <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <section>
          <ul className="border-t border-obsidian">
            {users.map((u) => (
              <li key={u.id} className="border-b border-concrete py-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-mist font-medium">{u.name[0]?.toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{u.name}{u.id === me.id && <span className="text-steel"> (you)</span>}</p>
                    <p className="truncate text-sm text-steel">{u.email}</p>
                  </div>
                  {u.id !== me.id ? (
                    <div className="flex gap-1">
                      {(["admin", "manager", "fan"] as const).map((r) => (
                        <form key={r} action={setUserRole}>
                          <input type="hidden" name="userId" value={u.id} />
                          <input type="hidden" name="role" value={r} />
                          <button className={clsx("chip !px-3 !py-1 capitalize", u.role === r && "chip-active")}>{r}</button>
                        </form>
                      ))}
                    </div>
                  ) : (
                    <span className="chip chip-active capitalize">{u.role}</span>
                  )}
                </div>
                {u.role === "manager" && leagues.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 pl-[52px]">
                    <span className="text-sm text-steel">Manages:</span>
                    {leagues.map((l) => {
                      const on = links.some((x) => x.userId === u.id && x.leagueId === l.id);
                      return (
                        <form key={l.id} action={toggleLeagueManager}>
                          <input type="hidden" name="userId" value={u.id} />
                          <input type="hidden" name="leagueId" value={l.id} />
                          <button className={clsx("chip !px-3 !py-1", on && "chip-active")}>{on ? "✓ " : "+ "}{l.name}</button>
                        </form>
                      );
                    })}
                  </div>
                )}
                {u.id !== me.id && (
                  <details className="mt-3 pl-[52px]">
                    <summary className="cursor-pointer text-sm text-steel hover:text-obsidian">More</summary>
                    <div className="mt-3 flex flex-wrap items-start gap-3">
                      <ActionForm action={resetUserPassword} className="flex gap-2" resetOnSuccess>
                        <input type="hidden" name="userId" value={u.id} />
                        <input className="input !py-2" name="password" type="password" placeholder="New password" minLength={8} autoComplete="new-password" />
                        <SubmitButton variant="ghost" className="btn-sm">Reset</SubmitButton>
                      </ActionForm>
                      <form action={deleteUser}>
                        <input type="hidden" name="userId" value={u.id} />
                        <ConfirmButton message={`Delete ${u.name}'s account?`} className="btn-sm">Delete user</ConfirmButton>
                      </form>
                    </div>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </section>

        <aside>
          <ActionForm action={createUser} className="space-y-4 bg-mist p-5" resetOnSuccess>
            <h2 className="text-xl font-medium">Add a manager or admin</h2>
            <div>
              <label className="label" htmlFor="u-name">Name</label>
              <input className="input" id="u-name" name="name" required />
            </div>
            <div>
              <label className="label" htmlFor="u-email">Email</label>
              <input className="input" id="u-email" name="email" type="email" required />
            </div>
            <div>
              <label className="label" htmlFor="u-pass">Temporary password</label>
              <input className="input" id="u-pass" name="password" type="text" minLength={8} autoComplete="off" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="u-role">Role</label>
                <select className="input" id="u-role" name="role" defaultValue="manager">
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                  <option value="fan">Fan</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="u-league">League</label>
                <select className="input" id="u-league" name="leagueId">
                  <option value="">None</option>
                  {leagues.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
            </div>
            <SubmitButton className="w-full">Create account</SubmitButton>
          </ActionForm>
        </aside>
      </div>
    </div>
  );
}
