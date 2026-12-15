import Link from "next/link";
import type { Season } from "@/db/schema";

/** Season switcher for management pages (links keep the page, swap ?season=). */
export function ManageSeasonBar({ seasons, season, base }: { seasons: Season[]; season: Season | null; base: string }) {
  if (seasons.length < 2) return null;
  return (
    <div className="no-scrollbar -mx-5 mb-8 flex items-center gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
      <span className="shrink-0 text-sm text-steel">Season</span>
      {seasons.map((s) => (
        <Link key={s.id} href={`${base}?season=${s.id}`} className={s.id === season?.id ? "chip chip-active" : "chip"}>
          {s.name}
          {s.status === "current" ? " · current" : s.status === "upcoming" ? " · upcoming" : ""}
        </Link>
      ))}
    </div>
  );
}
