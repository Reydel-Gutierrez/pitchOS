import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { loadManagedLeague, nextSundayISO } from "@/lib/manage-data";
import { allows, NEEDS } from "@/lib/permissions";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { ManageSeasonBar } from "@/components/ManageSeasonBar";
import { TeamCrest } from "@/components/TeamCrest";
import { StatusPill } from "@/components/StatusPill";
import { EmptyState } from "@/components/SectionTitle";
import { fmtDay, fmtTime } from "@/lib/format";
import { createMatch, generateSchedule } from "../../actions";
import type { Match } from "@/db/schema";

export default async function ManageSchedule({ params, searchParams }: PageProps<"/manage/l/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const seasonId = typeof sp.season === "string" ? sp.season : undefined;
  const divFilter = typeof sp.div === "string" ? sp.div : undefined;
  const { league, role, seasons, season, seasonComps, seasonDivs, teams, entries, matches } = await loadManagedLeague(id, "score", seasonId);
  const canManage = allows(role, NEEDS.manage);
  const tz = league.timezone;
  const tm = new Map(teams.map((t) => [t.id, t]));
  const base = `/manage/l/${league.id}`;
  const divName = (dId: string | null) => {
    const d = seasonDivs.find((x) => x.id === dId);
    if (!d) return "";
    const c = seasonComps.find((x) => x.id === d.competitionId);
    return seasonDivs.length > 1 ? `${c?.name ?? ""} · ${d.name}` : "";
  };
  const shown = divFilter ? matches.filter((m) => m.divisionId === divFilter) : matches;
  const rounds = new Map<number, Match[]>();
  for (const m of shown) rounds.set(m.round, [...(rounds.get(m.round) ?? []), m]);
  const maxRound = Math.max(0, ...shown.map((m) => m.round));
  const seasonQ = season ? `season=${season.id}` : "";

  if (!season) {
    return (
      <EmptyState title="No seasons yet">
        {canManage ? (
          <>
            Create one on <Link className="underline" href={`${base}/seasons`}>Seasons &amp; divisions</Link>.
          </>
        ) : (
          "A manager needs to create the first season."
        )}
      </EmptyState>
    );
  }

  return (
    <div>
      <ManageSeasonBar seasons={seasons} season={season} base={base} />
      {seasonDivs.length > 1 && (
        <div className="no-scrollbar -mx-5 mb-8 flex items-center gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
          <span className="shrink-0 text-sm text-steel">Division</span>
          <Link href={`${base}?${seasonQ}`} className={!divFilter ? "chip chip-active" : "chip"}>All</Link>
          {seasonDivs.map((d) => (
            <Link key={d.id} href={`${base}?${seasonQ}&div=${d.id}`} className={divFilter === d.id ? "chip chip-active" : "chip"}>
              {divName(d.id)}
            </Link>
          ))}
        </div>
      )}
      <div className={canManage ? "grid gap-12 lg:grid-cols-[1fr_380px] lg:gap-16" : ""}>
        <div className="space-y-10">
          {shown.length === 0 && (
            <EmptyState title="No matches yet">
              {!canManage ? (
                "A manager needs to build the schedule first."
              ) : entries.length < 2 ? (
                <>
                  Start by <Link className="underline" href={`${base}/teams?${seasonQ}`}>adding teams</Link> to a division, then generate a schedule.
                </>
              ) : (
                "Generate a full round-robin schedule for a division in one step."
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
                  const dn = divFilter ? "" : divName(m.divisionId);
                  return (
                    <li key={m.id}>
                      <Link href={`/manage/match/${m.id}`} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-concrete py-3 hover:bg-mist sm:grid-cols-[150px_1fr_auto]">
                        <span className="hidden text-sm text-steel sm:block">
                          {fmtDay(m.kickoff, tz)} · {fmtTime(m.kickoff, tz)}
                          {dn && <span className="block truncate">{dn}</span>}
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

        {canManage && (
          <aside className="space-y-10">
            <section className="bg-mist p-5">
              <h2 className="text-xl font-medium">Generate schedule</h2>
              <p className="mt-1 text-sm text-steel">Every team in the division plays every other team. Played matches are always kept.</p>
              <ActionForm action={generateSchedule} className="mt-5 space-y-4">
                <DivisionSelect id="g-div" divisions={seasonDivs} label={divName} value={divFilter} />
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
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="replace" className="size-4 accent-obsidian" /> Replace unplayed matches
                </label>
                <SubmitButton className="w-full">Generate</SubmitButton>
              </ActionForm>
            </section>

            <section className="border-t border-obsidian pt-5">
              <h2 className="text-xl font-medium">Add a single match</h2>
              <ActionForm action={createMatch} className="mt-5 space-y-4" resetOnSuccess>
                <DivisionSelect id="m-div" divisions={seasonDivs} label={divName} value={divFilter} />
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
        )}
      </div>
    </div>
  );
}

function DivisionSelect({ id, divisions, label, value }: { id: string; divisions: { id: string; name: string }[]; label: (id: string) => string; value?: string }) {
  if (divisions.length === 1) return <input type="hidden" name="divisionId" value={divisions[0].id} />;
  return (
    <div>
      <label className="label" htmlFor={id}>Division</label>
      <select className="input" id={id} name="divisionId" defaultValue={value} required>
        {divisions.map((d) => <option key={d.id} value={d.id}>{label(d.id) || d.name}</option>)}
      </select>
    </div>
  );
}
