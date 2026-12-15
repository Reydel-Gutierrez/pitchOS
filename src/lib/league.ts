import "server-only";
import { notFound } from "next/navigation";
import { getLeagueBundle, getLeagues } from "./data";

export async function loadLeague(params: Promise<{ slug: string }>) {
  const { slug } = await params;
  const bundle = await getLeagueBundle(slug);
  if (!bundle) notFound();
  return bundle;
}

export async function leagueStaticParams() {
  const leagues = await getLeagues();
  return leagues.map((l) => ({ slug: l.slug }));
}
