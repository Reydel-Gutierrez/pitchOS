"use client";

import { usePathname, useRouter } from "next/navigation";

type Opt = { slug: string; name: string; status?: string };

/** Season + competition switcher. Keeps the current tab, swaps ?season= / ?comp=. */
export function SeasonPicker({
  seasons,
  season,
  currentSlug,
  competitions,
  comp,
}: {
  seasons: Opt[];
  season: string;
  currentSlug: string;
  competitions: Opt[];
  comp: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const go = (s: string, c: string | null) => {
    const qs = new URLSearchParams();
    if (s !== currentSlug) qs.set("season", s);
    if (c && c !== competitions[0]?.slug) qs.set("comp", c);
    router.push(`${pathname}${qs.toString() ? `?${qs}` : ""}`);
  };
  if (seasons.length < 2 && competitions.length < 2) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center gap-3">
      {seasons.length > 1 && (
        <label className="flex items-center gap-2 text-sm text-steel">
          Season
          <select className="input !w-auto !py-2 font-medium" value={season} onChange={(e) => go(e.target.value, null)}>
            {seasons.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
                {s.status === "archived" ? " (archived)" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {competitions.length > 1 && (
        <div className="flex gap-2">
          {competitions.map((c) => (
            <button key={c.slug} onClick={() => go(season, c.slug)} className={c.slug === comp ? "chip chip-active" : "chip"}>
              {c.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function ArchivedNotice({ name, href }: { name: string; href: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 bg-mist px-4 py-3 text-sm">
      <span>
        You&apos;re viewing the <strong className="font-medium">{name}</strong> season archive.
      </span>
      <a href={href} className="font-medium underline underline-offset-4">
        Back to the current season
      </a>
    </div>
  );
}
