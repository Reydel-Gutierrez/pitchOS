import { asc } from "drizzle-orm";
import { clsx } from "clsx";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/permissions";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/ActionForm";
import { createUser, deleteUser, resetUserPassword, setMembership, setPlatformRole } from "../actions";

export default async function UsersPage() {
  const me = await requireAdmin();
  const users = await db.select().from(schema.users).orderBy(asc(schema.users.role), asc(schema.users.name));
  const leagues = await db.select().from(schema.leagues).orderBy(asc(schema.leagues.name));
  const members = await db.select().from(schema.leagueMembers);
  const lm = new Map(leagues.map((l) => [l.id, l]));

  return (
    <div className="space-y-12">
      <div>
        <h1 className="display text-5xl md:text-[76px]">Users &amp; permissions</h1>
        <p className="mt-3 max-w-2xl text-steel">
          Platform admins manage every league. Everyone else gets a role per league: owner, manager or scorekeeper. Fans can sign in to follow leagues and teams. Visitors never need an account.
        </p>
      </div>

      <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <section>
          <ul className="border-t border-obsidian">
            {users.map((u) => {
              const mine = members.filter((m) => m.userId === u.id);
              return (
                <li key={u.id} className="border-b border-concrete py-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="grid size-10 place-items-center rounded-full bg-mist font-medium">{u.name[0]?.toUpperCase()}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {u.name}
                        {u.id === me.id && <span className="text-steel"> (you)</span>}
                      </p>
                      <p className="truncate text-sm text-steel">{u.email}</p>
                    </div>
                    {u.id !== me.id ? (
                      <div className="flex gap-1">
                        {(["admin", "user"] as const).map((r) => (
                          <form key={r} action={setPlatformRole}>
                            <input type="hidden" name="userId" value={u.id} />
                            <input type="hidden" name="role" value={r} />
                            <button className={clsx("chip !px-3 !py-1", u.role === r && "chip-active")}>{r === "admin" ? "Platform admin" : "Member"}</button>
                          </form>
                        ))}
                      </div>
                    ) : (
                      <span className="chip chip-active">Platform admin</span>
                    )}
                  </div>
                  <div className="mt-3 space-y-2 pl-[52px]">
                    {mine.map((m) => (
                      <form key={m.leagueId} action={setMembership} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="userId" value={u.id} />
                        <input type="hidden" name="leagueId" value={m.leagueId} />
                        <span className="min-w-0 flex-1 truncate text-sm">{lm.get(m.leagueId)?.name}</span>
                        <select className="input !w-auto !py-1.5 text-sm" name="role" defaultValue={m.role} aria-label="League role">
                          <option value="owner">{ROLE_LABEL.owner}</option>
                          <option value="manager">{ROLE_LABEL.manager}</option>
                          <option value="scorekeeper">{ROLE_LABEL.scorekeeper}</option>
                          <option value="">Remove access</option>
                        </select>
                        <button className="btn-ghost btn-sm">Save</button>
                      </form>
                    ))}
                    {leagues.some((l) => !mine.some((m) => m.leagueId === l.id)) && (
                      <form action={setMembership} className="flex flex-wrap items-center gap-2">
                        <input type="hidden" name="userId" value={u.id} />
                        <select className="input !w-auto min-w-0 flex-1 !py-1.5 text-sm" name="leagueId" aria-label="Add to league">
                          {leagues.filter((l) => !mine.some((m) => m.leagueId === l.id)).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                        </select>
                        <select className="input !w-auto !py-1.5 text-sm" name="role" defaultValue="manager" aria-label="Role">
                          <option value="owner">{ROLE_LABEL.owner}</option>
                          <option value="manager">{ROLE_LABEL.manager}</option>
                          <option value="scorekeeper">{ROLE_LABEL.scorekeeper}</option>
                        </select>
                        <button className="btn-ghost btn-sm">Give access</button>
                      </form>
                    )}
                  </div>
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
              );
            })}
          </ul>
        </section>

        <aside>
          <ActionForm action={createUser} className="space-y-4 bg-mist p-5" resetOnSuccess>
            <h2 className="text-xl font-medium">Create an account</h2>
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
            <div>
              <label className="label" htmlFor="u-prole">Platform role</label>
              <select className="input" id="u-prole" name="platformRole" defaultValue="user">
                <option value="user">Member</option>
                <option value="admin">Platform admin</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="u-league">League</label>
                <select className="input" id="u-league" name="leagueId">
                  <option value="">None</option>
                  {leagues.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="u-lrole">League role</label>
                <select className="input" id="u-lrole" name="leagueRole" defaultValue="manager">
                  <option value="owner">{ROLE_LABEL.owner}</option>
                  <option value="manager">{ROLE_LABEL.manager}</option>
                  <option value="scorekeeper">{ROLE_LABEL.scorekeeper}</option>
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
