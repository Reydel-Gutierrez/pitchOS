import type { LeagueView } from "@/lib/league";
import { leagueHref } from "@/lib/league";
import { currentSeason } from "@/lib/data";
import { ArchivedNotice, SeasonPicker } from "./SeasonPicker";

/** Season/competition switcher and archive notice shown at the top of each league page. */
export function ViewHeader({ view, path }: { view: LeagueView; path: string }) {
  const cur = currentSeason(view.seasons)!;
  return (
    <>
      {!view.isCurrent && <ArchivedNotice name={view.season.name} href={leagueHref(view.league.slug, path)} />}
      <SeasonPicker
        seasons={view.seasons.map((s) => ({ slug: s.slug, name: s.name, status: s.status }))}
        season={view.season.slug}
        currentSlug={cur.slug}
        competitions={view.seasonCompetitions.map((c) => ({ slug: c.slug, name: c.name }))}
        comp={view.competition?.slug ?? null}
      />
    </>
  );
}
