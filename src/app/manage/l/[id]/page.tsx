import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { loadManagedLeague, nextSundayISO } from "@/lib/manage-data";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { TeamCrest } from "@/components/TeamCrest";
import { StatusPill } from "@/components/StatusPill";
import { EmptyState } from "@/components/SectionTitle";
import { fmtDay, fmtTime } from "@/lib/format";
import { createMatch, generateSchedule } from "../../actions";
import type { Match } from "@/db/schema";

export default async function ManageSchedule({ params }: PageProps<"/manage/l/[id]">) {
  const { id } = await params;
  const { league, teams, matches } = await loadManagedLeague(id);
  const tz = league.timezone;
  const tm = new Map(teams.map((t) => [t.id, t]));
  const rounds = new Map<number, Match[]>();
  for (const m of matches) rounds.set(m.round, [...(rounds.get(m.round) ?? []), m]);
  const maxRound = Math.max(0, ...matches.map((m) => m.round));

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16">
      <div className="space-y-10">
        {matches.length === 0 && (
          <EmptyState title="No matches yet">
            {teams.length < 2 ? (
              <>
                Start by <Link className="underline" href={`/manage/l/${league.id}/teams`}>adding teams</Link>, then generate a schedule.
              </>
            ) : (
              "Generate a full round-robin schedule in one step."
            )}
          </EmptyState>
        )}
        {[...rounds.entries()].map(([r, ms]) => (
          <section key={r}>
            <h2 className="mb-3 text-xl font-medium">Matchday {r}</h2>
            <ul className="border-t border-obsidian">
              {ms.map((m) => {
                const h = tm.get(m.homeTeamId)!;
                const a = tm.get(m.awayTeamId)!;
                const scored = m.status === "finished" || m.status === "live";
                return (
                  <li key={m.id}>
                    <Link href={`/manage/match/${m.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-concrete py-3 hover:bg-mist sm:grid-cols-[150px_1fr_auto]">
                      <span className="hidden text-sm text-steel sm:block">
                        {fmtDay(m.kickoff, tz)} · {fmtTime(m.kickoff, tz)}
                      </span>
                      <span className="flex min-w-0 items-center gap-2">
                        <TeamCrest team={h} size={20} />
                        <span className="truncate">{h.name}</span>
                        <span className="tabular shrink-0 px-1 font-display text-lg">{scored ? `${m.homeScore} – ${m.awayScore}` : "vs"}</span>
                        <span className="truncate">{a.name}</span>
                        <TeamCrest team={a} size={20} />
                      </span>
                      <span className="flex items-center gap-2">
                        <StatusPill status={m.status} />
                        <ChevronRight className="size-4 text-faint" />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <aside className="space-y-10">
        <section className="bg-mist p-5">
          <h2 className="text-xl font-medium">Generate schedule</h2>
          <p className="mt-1 text-sm text-steel">Every team plays every other team. Played matches are always kept.</p>
          <ActionForm action={generateSchedule} className="mt-5 space-y-4">
            <input type="hidden" name="leagueId" value={league.id} />
            <div>
              <label className="label" htmlFor="g-date">First matchday</label>
              <input className="input" type="date" id="g-date" name="firstDate" defaultValue={nextSundayISO()} required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="g-days">Days between</label>
                <input className="input" type="number" min={1} id="g-days" name="daysBetween" defaultValue={7} />
              </div>
              <div>
                <label className="label" htmlFor="g-times">Kick-off times</label>
                <input className="input" id="g-times" name="times" defaultValue="10:00, 12:00" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="g-venues">Fields / venues</label>
              <input className="input" id="g-venues" name="venues" placeholder="Field 1, Field 2" />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="doubleRound" defaultChecked className="size-4 accent-obsidian" /> Home and away (play each team twice)
            </label>
            {matches.length > 0 && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="replace" className="size-4 accent-obsidian" /> Replace unplayed matches
              </label>
            )}
            <SubmitButton className="w-full">Generate</SubmitButton>
          </ActionForm>
        </section>

        <section className="border-t border-obsidian pt-5">
          <h2 className="text-xl font-medium">Add a single match</h2>
          <ActionForm action={createMatch} className="mt-5 space-y-4" resetOnSuccess>
            <input type="hidden" name="leagueId" value={league.id} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="m-home">Home</label>
                <select className="input" id="m-home" name="homeTeamId" required>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="m-away">Away</label>
                <select className="input" id="m-away" name="awayTeamId" defaultValue={teams[1]?.id} required>
                  {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-[1fr_90px] gap-3">
              <div>
                <label className="label" htmlFor="m-ko">Kick-off ({tz})</label>
                <input className="input" type="datetime-local" id="m-ko" name="kickoff" />
              </div>
              <div>
                <label className="label" htmlFor="m-round">Matchday</label>
                <input className="input" type="number" min={1} id="m-round" name="round" defaultValue={maxRound || 1} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="m-venue">Venue</label>
              <input className="input" id="m-venue" name="venue" />
            </div>
            <SubmitButton variant="ghost" className="w-full">Add match</SubmitButton>
          </ActionForm>
        </section>
      </aside>
    </div>
  );
}
