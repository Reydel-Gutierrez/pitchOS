import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { loadManagedLeague } from "@/lib/manage-data";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { TeamCrest } from "@/components/TeamCrest";
import { EmptyState } from "@/components/SectionTitle";
import { createTeam } from "../../../actions";

export default async function ManageTeams({ params }: PageProps<"/manage/l/[id]/teams">) {
  const { id } = await params;
  const { league, teams } = await loadManagedLeague(id);
  const ps = teams.length ? await db.select({ teamId: schema.players.teamId }).from(schema.players).where(inArray(schema.players.teamId, teams.map((t) => t.id))) : [];
  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
      <section>
        <h2 className="mb-4 text-2xl font-medium tracking-tight">{teams.length} teams</h2>
        {teams.length ? (
          <ul className="border-t border-obsidian">
            {teams.map((t) => (
              <li key={t.id}>
                <Link href={`/manage/team/${t.id}`} className="flex items-center gap-4 border-b border-concrete py-3.5 hover:bg-mist">
                  <TeamCrest team={t} size={32} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{t.name}</span>
                    <span className="text-sm text-steel">
                      {ps.filter((p) => p.teamId === t.id).length} players{t.coach ? ` · Coach ${t.coach}` : ""}
                    </span>
                  </span>
                  <ChevronRight className="size-4 text-faint" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No teams yet">Add your first team on the right.</EmptyState>
        )}
      </section>
      <aside>
        <section className="bg-mist p-5">
          <h2 className="text-xl font-medium">Add a team</h2>
          <ActionForm action={createTeam} className="mt-5 space-y-4" resetOnSuccess>
            <input type="hidden" name="leagueId" value={league.id} />
            <div>
              <label className="label" htmlFor="t-name">Team name</label>
              <input className="input" id="t-name" name="name" required />
            </div>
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
  );
}
