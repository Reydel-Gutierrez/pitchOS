"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { clsx } from "clsx";
import { CalendarDays, Home, ListOrdered, Shield, Trophy } from "lucide-react";

/** mode "inline": desktop links for the league top bar. mode "bottom": the phone tab bar (must sit outside any blurred/sticky parent). */
export function LeagueTabs({
  slug,
  accent = "#111111",
  mode = "inline",
}: {
  slug: string;
  accent?: string;
  mode?: "inline" | "bottom";
}) {
  const pathname = usePathname();
  const sp = useSearchParams();
  const qs = new URLSearchParams();
  for (const k of ["season", "comp"]) {
    const v = sp.get(k);
    if (v) qs.set(k, v);
  }
  const q = qs.toString() ? `?${qs}` : "";
  const base = `/${slug}`;
  const tabs = [
    { href: base, label: "Overview", icon: Home },
    { href: `${base}/matches`, label: "Matches", icon: CalendarDays },
    { href: `${base}/table`, label: "Table", icon: ListOrdered },
    { href: `${base}/stats`, label: "Stats", icon: Trophy },
    { href: `${base}/teams`, label: "Teams", icon: Shield },
  ];
  const isActive = (href: string) =>
    href === base ? pathname === base : pathname.startsWith(href);

  if (mode === "inline")
    return (
      <nav
        className="hidden h-full items-stretch gap-7 lg:flex"
        aria-label="League sections"
      >
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href + q}
            className={clsx(
              "relative flex items-center text-[15px] font-medium transition",
              isActive(t.href)
                ? "text-obsidian"
                : "text-steel hover:text-obsidian",
            )}
          >
            {t.label}
            {isActive(t.href) && (
              <span
                className="absolute inset-x-0 bottom-0 h-0.5"
                style={{ background: accent }}
              />
            )}
          </Link>
        ))}
      </nav>
    );
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-concrete bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      aria-label="League sections"
    >
      <div className="mx-auto grid max-w-md grid-cols-5">
        {tabs.map((t) => {
          const active = isActive(t.href);
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href + q}
              className={clsx(
                "flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium",
                active ? "text-obsidian" : "text-faint",
              )}
            >
              <Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.6} />
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
