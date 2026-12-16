import Link from "next/link";
import { Clock, MonitorPlay as Youtube, Play } from "lucide-react";
import type { Match, Team } from "@/db/schema";
import { fmtDay, fmtTime } from "@/lib/format";
import { youtubeEmbed, youtubeId, youtubeThumb } from "@/lib/video";

const kind = (m: Match) => (m.status === "live" ? "Watch live" : m.status === "finished" ? "Full match replay" : "Live stream");

/** The not-ready message, worded for where the match is. */
function notReady(m: Match) {
  if (m.status === "finished") return "The replay isn't up yet. Check back soon.";
  if (m.status === "live") return "The stream link isn't up yet. It will show here as soon as the league posts it.";
  if (m.status === "postponed") return "This match was postponed. A stream link will show here once it's rescheduled.";
  return "The stream link will show here before kick-off.";
}

/** Under a match: the YouTube player when the league has posted a link, otherwise a clear "not ready yet". */
export function MatchVideo({ match }: { match: Match }) {
  const id = youtubeId(match.videoUrl);
  return (
    <section aria-label="Watch">
      <div className="mb-4 flex max-w-4xl items-end justify-between gap-4">
        <h2 className="flex items-center gap-2 text-2xl font-medium tracking-tight">
          {match.status === "live" && match.videoUrl && <span className="size-2 rounded-full bg-live animate-pulse-live" />}
          {kind(match)}
        </h2>
        {match.videoUrl && (
          <a href={match.videoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium underline underline-offset-4">
            <Youtube className="size-4" /> Open on YouTube
          </a>
        )}
      </div>
      {id ? (
        <div className="relative aspect-video w-full max-w-4xl overflow-hidden bg-obsidian">
          <iframe
            src={youtubeEmbed(id)}
            title={kind(match)}
            className="absolute inset-0 size-full"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      ) : match.videoUrl ? (
        <a href={match.videoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 bg-obsidian p-6 text-paper hover:bg-obsidian/90">
          <span className="grid size-14 place-items-center rounded-full bg-paper text-obsidian">
            <Play className="size-6 fill-current" />
          </span>
          <span>
            <span className="block text-lg font-medium">{kind(match)} on YouTube</span>
            <span className="text-sm text-paper/70">Opens the league&apos;s channel</span>
          </span>
        </a>
      ) : (
        <div className="flex items-center gap-4 border border-dashed border-concrete bg-mist p-6">
          <span className="grid size-12 shrink-0 place-items-center rounded-full border border-concrete bg-paper text-steel">
            <Clock className="size-5" />
          </span>
          <span>
            <span className="block font-medium">Link not ready yet</span>
            <span className="text-sm text-steel">{notReady(match)}</span>
          </span>
        </div>
      )}
    </section>
  );
}

/**
 * On the league home: the one game to watch right now (live, else next up),
 * with its stream when posted and an honest "not ready yet" when it isn't.
 */
export function WatchCard({ match, home, away, tz, leagueSlug }: { match: Match; home: Team; away: Team; tz: string; leagueSlug: string }) {
  const id = youtubeId(match.videoUrl);
  const live = match.status === "live";
  const href = match.videoUrl ?? `/${leagueSlug}/m/${match.id}`;
  const external = !!match.videoUrl;
  const title = `${home.name} v ${away.name}`;
  const when = live ? "Live now" : match.status === "finished" ? `Played ${fmtDay(match.kickoff, tz)}` : `${fmtDay(match.kickoff, tz)} · ${fmtTime(match.kickoff, tz)}`;
  const body = (
    <>
      <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-obsidian sm:w-56">
        {id ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={youtubeThumb(id)} alt="" className="size-full object-cover opacity-80 transition group-hover:opacity-100" loading="lazy" />
        ) : (
          <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 60% 90% at 0% 50%, ${home.color}88, transparent 70%), radial-gradient(ellipse 60% 90% at 100% 50%, ${away.color}88, transparent 70%)` }} />
        )}
        <span className={`absolute inset-0 m-auto grid size-12 place-items-center rounded-full ${match.videoUrl ? "bg-paper text-obsidian" : "bg-paper/15 text-paper/70"}`}>
          {match.videoUrl ? <Play className="size-5 translate-x-px fill-current" /> : <Clock className="size-5" />}
        </span>
        {live && match.videoUrl && (
          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-live px-2 py-0.5 text-xs font-medium text-paper">
            <span className="size-1.5 rounded-full bg-paper" /> LIVE
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1 py-1">
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-steel">{live ? "Watch live" : "Up next on stream"}</p>
        <p className="mt-1 text-lg font-medium leading-tight">{title}</p>
        <p className="text-sm text-steel">{when}</p>
        <p className={`mt-3 inline-flex items-center gap-1.5 text-sm font-medium ${match.videoUrl ? "" : "text-steel"}`}>
          {match.videoUrl ? (
            <>
              <Youtube className="size-4" /> {live ? "Watch on YouTube" : "Stream link is ready"}
            </>
          ) : (
            "Link not ready yet"
          )}
        </p>
      </div>
    </>
  );
  const cls = "group flex flex-col gap-4 border border-concrete p-3 transition hover:bg-mist sm:flex-row sm:items-center";
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {body}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {body}
    </Link>
  );
}
