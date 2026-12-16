import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import { loadManagedMatch } from "@/lib/manage-data";
import { ActionForm, ConfirmButton, SubmitButton } from "@/components/ActionForm";
import { QuickScore } from "@/components/QuickScore";
import { TeamCrest } from "@/components/TeamCrest";
import { toLocalInput } from "@/lib/format";
import { allows, NEEDS } from "@/lib/permissions";
import { addEvent, deleteEvent, deleteMatch, setMatchVideo, updateMatch } from "../../actions";

const LABEL = { goal: "Goal", penalty: "Penalty goal", own_goal: "Own goal", yellow: "Yellow card", red: "Red card" } as const;

export default async function ManageMatch({ params }: PageProps<"/manage/match/[id]">) {
  const { id } = await params;
  const { league, role, match, home, away, players, events } = await loadManagedMatch(id);
  const canManage = allows(role, NEEDS.manage);
  const tz = league.timezone;
  const pm = new Map(players.map((p) => [p.id, p]));

  return (
    <div className="space-y-12">
      <div>
        <Link href={`/manage/l/${league.id}?season=${match.seasonId}`} className="inline-flex items-center gap-2 text-sm text-steel hover:text-obsidian">
          <ArrowLeft className="size-4" /> {league.name}
        </Link>
        <h1 className="display mt-4 text-4xl md:text-6xl">
          {home.shortName} v {away.shortName}
        </h1>
        <Link href={`/${league.slug}/m/${match.id}`} className="mt-2 inline-block text-sm font-medium underline underline-offset-4">
          View public match page
        </Link>
      </div>

      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-10">
          <section>
            <h2 className="mb-4 text-2xl font-medium tracking-tight">Live score</h2>
            <QuickScore match={match} home={home} away={away} tz={tz} />
          </section>

          <section>
            <h2 className="mb-1 text-2xl font-medium tracking-tight">Watch link</h2>
            <p className="mb-4 text-sm text-steel">Paste the YouTube link for this game: the live stream before kick-off, or the replay after. It shows under the match for everyone.</p>
            <ActionForm action={setMatchVideo} className="flex flex-col gap-2 sm:flex-row">
              <input type="hidden" name="matchId" value={match.id} />
              <input className="input" type="text" inputMode="url" name="videoUrl" defaultValue={match.videoUrl ?? ""} placeholder="https://youtube.com/watch?v=…" aria-label="YouTube link" />
              <SubmitButton variant="ghost" className="shrink-0">Save link</SubmitButton>
            </ActionForm>
          </section>

          <section>
            <h2 className="mb-4 text-2xl font-medium tracking-tight">Goals &amp; cards</h2>
            <ActionForm action={addEvent} className="bg-mist p-5" resetOnSuccess>
              <input type="hidden" name="matchId" value={match.id} />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_80px]">
                <div className="col-span-2 sm:col-span-1">
                  <label className="label" htmlFor="e-player">Player</label>
                  <select className="input" id="e-player" name="playerId">
                    {[home, away].map((t) => (
                      <optgroup key={t.id} label={t.name}>
                        {players.filter((p) => p.teamId === t.id).map((p) => (
                          <option key={p.id} value={p.id}>{p.number != null ? `${p.number}. ` : ""}{p.name}</option>
                        ))}
                      </optgroup>
                    ))}
                    <option value="">Unknown player…</option>
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="e-type">Event</label>
                  <select className="input" id="e-type" name="type">
                    {Object.entries(LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="e-min">Minute</label>
                  <input className="input" id="e-min" name="minute" type="number" min={0} max={130} inputMode="numeric" />
                </div>
              </div>
              <div className="mt-3">
                <label className="label" htmlFor="e-assist">Assist (goals only)</label>
                <select className="input" id="e-assist" name="assistPlayerId" defaultValue="">
                  <option value="">No assist</option>
                  {[home, away].map((t) => (
                    <optgroup key={t.id} label={t.name}>
                      {players.filter((p) => p.teamId === t.id).map((p) => (
                        <option key={p.id} value={p.id}>{p.number != null ? `${p.number}. ` : ""}{p.name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="mt-3">
                <label className="label" htmlFor="e-team">Team (only needed for an unknown player)</label>
                <select className="input" id="e-team" name="teamId">
                  <option value={home.id}>{home.name}</option>
                  <option value={away.id}>{away.name}</option>
                </select>
              </div>
              <label className="mt-4 flex items-center gap-2 text-sm">
                <input type="checkbox" name="syncScore" defaultChecked className="size-4 accent-obsidian" /> Goals also update the score
              </label>
              <SubmitButton className="mt-4">Add event</SubmitButton>
            </ActionForm>
            {events.length > 0 && (
              <ul className="mt-6 border-t border-obsidian">
                {events.map((e) => {
                  const p = e.playerId ? pm.get(e.playerId) : null;
                  const team = e.teamId === home.id ? home : away;
                  return (
                    <li key={e.id} className="flex items-center gap-3 border-b border-concrete py-3">
                      <span className="w-10 font-display text-lg tabular">{e.minute != null ? `${e.minute}′` : "–"}</span>
                      <TeamCrest team={team} size={20} />
                      <span className="min-w-0 flex-1 truncate">
                        {p?.name ?? "Unknown"} <span className="text-steel">· {LABEL[e.type]}{e.assistPlayerId && pm.get(e.assistPlayerId) ? ` · assist ${pm.get(e.assistPlayerId)!.name}` : ""}</span>
                      </span>
                      <form action={deleteEvent}>
                        <input type="hidden" name="eventId" value={e.id} />
                        <button className="grid size-8 place-items-center rounded-full hover:bg-mist" aria-label="Remove event">
                          <X className="size-4" />
                        </button>
                      </form>
                    </li>
                  );
                })}
              </ul>
            )}
            {!players.length && (
              <p className="mt-3 text-sm text-steel">
                Tip: add squads on the Teams page so you can pick scorers by name.
              </p>
            )}
          </section>
        </div>

        {canManage && (
        <section>
          <h2 className="mb-4 text-2xl font-medium tracking-tight">Match details</h2>
          <ActionForm action={updateMatch} className="space-y-4">
            <input type="hidden" name="matchId" value={match.id} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="u-status">Status</label>
                <select className="input" id="u-status" name="status" defaultValue={match.status}>
                  <option value="scheduled">Scheduled</option>
                  <option value="live">Live</option>
                  <option value="finished">Full time</option>
                  <option value="postponed">Postponed</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="u-round">Matchday</label>
                <input className="input" type="number" min={1} id="u-round" name="round" defaultValue={match.round} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="u-hs">{home.name}</label>
                <input className="input font-display text-2xl" type="number" min={0} inputMode="numeric" id="u-hs" name="homeScore" defaultValue={match.homeScore ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="u-as">{away.name}</label>
                <input className="input font-display text-2xl" type="number" min={0} inputMode="numeric" id="u-as" name="awayScore" defaultValue={match.awayScore ?? ""} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="u-ko">Kick-off ({tz})</label>
              <input className="input" type="datetime-local" id="u-ko" name="kickoff" defaultValue={toLocalInput(match.kickoff, tz)} />
            </div>
            <div>
              <label className="label" htmlFor="u-venue">Venue</label>
              <input className="input" id="u-venue" name="venue" defaultValue={match.venue ?? ""} />
            </div>
            <div>
              <label className="label" htmlFor="u-notes">Notes (shown publicly)</label>
              <textarea className="input min-h-24" id="u-notes" name="notes" defaultValue={match.notes ?? ""} />
            </div>
            <SubmitButton>Save match</SubmitButton>
          </ActionForm>
          <form action={deleteMatch} className="mt-10 border-t border-concrete pt-6">
            <input type="hidden" name="matchId" value={match.id} />
            <ConfirmButton message="Delete this match and its goals and cards? This can't be undone.">Delete match</ConfirmButton>
          </form>
        </section>
        )}
      </div>
    </div>
  );
}
