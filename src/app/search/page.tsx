import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getLeagueCards, getTeamIndex } from "@/lib/data";
import { LeagueTile } from "@/components/LeagueTile";
import { SearchBox } from "@/components/SearchBox";
import { EmptyState } from "@/components/SectionTitle";

export const metadata: Metadata = { title: "Find a league" };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main className="mx-auto max-w-[1440px] px-5 py-10 md:px-12 md:py-14">
      <h1 className="display text-5xl md:text-[76px]">Find a league</h1>
      <Suspense fallback={<div className="mt-8 h-14 max-w-xl rounded-full bg-mist" />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

async function Results({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = String(sp.q ?? "").trim();
  const city = String(sp.city ?? "").trim();
  const [leagues, teams] = await Promise.all([getLeagueCards(), getTeamIndex()]);
  const cities = [...new Set(leagues.map((l) => l.city).filter((c): c is string => !!c))].sort();
  const nq = norm(q);
  const hit = leagues.filter((l) => {
    if (city && l.city !== city) return false;
    if (!nq) return true;
    return [l.name, l.city, l.location, l.description].some((f) => f && norm(f).includes(nq)) || teams.some((t) => t.leagueSlug === l.slug && norm(t.name).includes(nq));
  });
  const teamHits = nq ? teams.filter((t) => norm(t.name).includes(nq)).slice(0, 12) : [];

  return (
    <>
      <div className="mt-8">
        <SearchBox defaultValue={q} />
      </div>
      {cities.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href={q ? `/search?q=${encodeURIComponent(q)}` : "/search"} className={!city ? "chip chip-active" : "chip"}>
            All cities
          </Link>
          {cities.map((c) => (
            <Link key={c} href={`/search?${new URLSearchParams({ ...(q ? { q } : {}), city: c })}`} className={city === c ? "chip chip-active" : "chip"}>
              {c}
            </Link>
          ))}
        </div>
      )}

      {teamHits.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-2xl font-medium tracking-tight">Teams</h2>
          <ul className="border-t border-obsidian">
            {teamHits.map((t) => (
              <li key={t.teamId}>
                <Link href={`/${t.leagueSlug}/teams/${t.slug}`} className="flex items-center justify-between gap-4 border-b border-concrete py-3 hover:bg-mist">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-sm text-steel">{t.leagueName}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-medium tracking-tight">
          {hit.length} league{hit.length === 1 ? "" : "s"}
          {q ? ` matching “${q}”` : ""}
          {city ? ` in ${city}` : ""}
        </h2>
        {hit.length ? (
          <div className="grid gap-x-3 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {hit.map((l) => (
              <LeagueTile key={l.id} league={l} />
            ))}
          </div>
        ) : (
          <EmptyState title="No leagues found">Try a different name or city.</EmptyState>
        )}
      </section>
    </>
  );
}
