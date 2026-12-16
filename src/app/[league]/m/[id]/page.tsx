import type { Metadata } from "next";
import { MatchVideo } from "@/components/MatchVideo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { clsx } from "clsx";
import { ArrowLeft } from "lucide-react";
import { getLeagueMeta, getMatchLocation, getSeasonData } from "@/lib/data";
import { leagueHref } from "@/lib/league";
import { TeamCrest } from "@/components/TeamCrest";
import { StatusPill } from "@/components/StatusPill";
import { fmtLongDay, fmtTime } from "@/lib/format";
import type { Team } from "@/db/schema";

export const metadata: Metadata = { title: "Match" };

const EVENT_LABEL = { goal: "Goal", penalty: "Penalty", own_goal: "Own goal", yellow: "Yellow card", red: "Red card" } as const;

export default function MatchPage({ params }: PageProps<"/[league]/m/[id]">) {
  return (
    <Suspense fallback={<div className="h-80 animate-pulse bg-mist" />}>
      <MatchView params={params} />
    </Suspense>
  );
}

async function MatchView({ params }: { params: Promise<{ league: string; id: string }> }) {
  const { league: slug, id } = await params;
  const loc = await getMatchLocation(id);
  // A match is only shown under its own league's address.
  if (!loc || loc.slug !== slug) notFound();
  const [meta, d] = await Promise.all([getLeagueMeta(slug), getSeasonData(loc.leagueId, loc.seasonId)]);
  const match = d.matches.find((m) => m.id === id);
  if (!meta || !match) notFound();
  const tz = meta.league.timezone;
  const season = meta.seasons.find((s) => s.id === match.seasonId)!;
  const comp = meta.competitions.find((c) => c.id === match.competitionId);
  const div = meta.divisions.find((x) => x.id === match.divisionId);
  const isCurrentSeason = season.id === meta.seasons.find((s) => s.status === "current")?.id;
  const sq = isCurrentSeason ? {} : { season: season.slug };
  const home = d.teams.find((t) => t.id === match.homeTeamId)!;
  const away = d.teams.find((t) => t.id === match.awayTeamId)!;
  const players = new Map(d.players.map((p) => [p.id, p]));
  const events = d.events.filter((e) => e.matchId === match.id).sort((a, c) => (a.minute ?? 0) - (c.minute ?? 0));
  const scored = match.status === "finished" || match.status === "live";
  const scorers = (teamId: string) =>
    events
      .filter((e) => (e.type === "goal" || e.type === "penalty" || e.type === "own_goal") && e.teamId === teamId)
      .map((e) => `${players.get(e.playerId ?? "")?.name ?? "Unknown"} ${e.minute ? `${e.minute}′` : ""}${e.type === "penalty" ? " (P)" : e.type === "own_goal" ? " (OG)" : ""}`);
  const h2h = d.matches.filter(
    (m) => m.id !== match.id && m.status === "finished" && ((m.homeTeamId === home.id && m.awayTeamId === away.id) || (m.homeTeamId === away.id && m.awayTeamId === home.id)),
  );

  return (
    <div className="-mx-5 -mt-10 md:-mx-12 md:-mt-12">
      <section className="relative isolate overflow-hidden bg-obsidian text-paper">
        <div
          className="absolute inset-0 -z-10 opacity-60"
          style={{ background: `radial-gradient(ellipse 40% 90% at 8% 60%, ${home.color}, transparent 70%), radial-gradient(ellipse 40% 90% at 92% 60%, ${away.color}, transparent 70%)` }}
        />
        <div className="px-5 pb-12 pt-6 md:px-12 md:pb-16">
          <Link href={leagueHref(slug, "matches", sq)} className="inline-flex items-center gap-2 text-sm text-paper/60 hover:text-paper">
            <ArrowLeft className="size-4" /> All matches
          </Link>
          <div className="mt-4 flex flex-col items-center text-center">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-paper/60">
              {[comp && meta.competitions.filter((c) => c.seasonId === season.id).length > 1 ? comp.name : null, div && meta.divisions.filter((x) => x.competitionId === div.competitionId).length > 1 ? div.name : null, `Matchday ${match.round}`].filter(Boolean).join(" · ")}
            </p>
            <p className="mt-1 text-sm text-paper/70">{fmtLongDay(match.kickoff, tz)}</p>
            <div className="mt-3">
              {match.status === "scheduled" ? (
                <span className="text-sm font-medium">Kick-off {match.kickoff ? fmtTime(match.kickoff, tz) : "TBD"}</span>
              ) : (
                <StatusPill status={match.status} className={match.status === "finished" ? "!bg-paper !text-obsidian" : undefined} />
              )}
            </div>
          </div>
          <div className="mx-auto mt-8 grid max-w-5xl grid-cols-[1fr_auto_1fr] items-start gap-3 md:gap-10">
            <Side team={home} href={leagueHref(slug, `teams/${home.slug}`, sq)} scorers={scorers(home.id)} />
            <div className="display tabular whitespace-nowrap pt-3 text-6xl md:pt-4 md:text-[120px]">
              {scored ? (
                <>
                  {match.homeScore ?? 0}
                  <span className="mx-2 text-paper/30 md:mx-4">–</span>
                  {match.awayScore ?? 0}
                </>
              ) : (
                <span className="text-paper/40">vs</span>
              )}
            </div>
            <Side team={away} href={leagueHref(slug, `teams/${away.slug}`, sq)} scorers={scorers(away.id)} />
          </div>
        </div>
      </section>

      <div className="grid gap-12 px-5 py-12 md:px-12 lg:grid-cols-[1fr_380px] lg:gap-16">
        <div className="lg:col-span-2">
          <MatchVideo match={match} />
        </div>
        <section>
          <h2 className="mb-4 text-2xl font-medium tracking-tight">Timeline</h2>
          {events.length ? (
            <ol className="border-t border-obsidian">
              {events.map((e) => {
                const isHome = e.teamId === home.id;
                return (
                  <li key={e.id} className={clsx("flex items-center gap-4 border-b border-concrete py-3.5", !isHome && "flex-row-reverse text-right")}>
                    <span className="w-10 shrink-0 font-display text-xl tabular">{e.minute ? `${e.minute}′` : "–"}</span>
                    <EventIcon type={e.type} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium leading-tight">{players.get(e.playerId ?? "")?.name ?? "Unknown player"}</p>
                      <p className="text-sm text-steel">
                        {EVENT_LABEL[e.type]}
                        {e.assistPlayerId && players.get(e.assistPlayerId) ? ` · Assist ${players.get(e.assistPlayerId)!.name}` : ""} · {isHome ? home.shortName : away.shortName}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            <div className="bg-mist px-6 py-12 text-center text-steel">
              {match.status === "scheduled" ? "Goals and cards will show up here during the match." : "No events recorded."}
            </div>
          )}
        </section>
        <aside className="space-y-10">
          <section>
            <h2 className="mb-4 text-2xl font-medium tracking-tight">Details</h2>
            <dl className="border-t border-obsidian">
              {[
                ["Date", fmtLongDay(match.kickoff, tz)],
                ["Kick-off", match.kickoff ? fmtTime(match.kickoff, tz) : "TBD"],
                ["Venue", match.venue ?? "TBD"],
                ["Season", season.name],
              ].map(([k, val]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-concrete py-3">
                  <dt className="text-steel">{k}</dt>
                  <dd className="text-right font-medium">{val}</dd>
                </div>
              ))}
            </dl>
            {match.notes && <p className="mt-4 text-steel">{match.notes}</p>}
          </section>
          {h2h.length > 0 && (
            <section>
              <h2 className="mb-4 text-2xl font-medium tracking-tight">Head to head</h2>
              <ul className="border-t border-obsidian">
                {h2h.map((m) => {
                  const hh = d.teams.find((t) => t.id === m.homeTeamId)!;
                  const aa = d.teams.find((t) => t.id === m.awayTeamId)!;
                  return (
                    <li key={m.id}>
                      <Link href={`/${slug}/m/${m.id}`} className="flex items-center justify-between gap-3 border-b border-concrete py-3 hover:bg-mist">
                        <span className="truncate">{hh.shortName}</span>
                        <span className="font-display text-xl tabular">
                          {m.homeScore} – {m.awayScore}
                        </span>
                        <span className="truncate">{aa.shortName}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

function Side({ team, href, scorers }: { team: Team; href: string; scorers: string[] }) {
  return (
    <div className="flex flex-col items-center text-center">
      <Link href={href} className="flex flex-col items-center gap-3">
        <TeamCrest team={team} size={112} className="size-[72px] drop-shadow-[0_10px_24px_rgba(0,0,0,0.5)] md:size-28" />
        <span className="text-base font-medium md:text-2xl">{team.name}</span>
      </Link>
      {scorers.length > 0 && (
        <ul className="mt-3 space-y-0.5 text-xs text-paper/70 md:text-sm">
          {scorers.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EventIcon({ type }: { type: keyof typeof EVENT_LABEL }) {
  if (type === "yellow") return <span className="h-5 w-3.5 shrink-0 rounded-[2px] bg-[#f5c400]" aria-hidden />;
  if (type === "red") return <span className="h-5 w-3.5 shrink-0 rounded-[2px] bg-live" aria-hidden />;
  return (
    <span className={clsx("grid size-7 shrink-0 place-items-center rounded-full text-sm", type === "own_goal" ? "bg-concrete" : "bg-obsidian text-paper")} aria-hidden>
      ⚽
    </span>
  );
}
