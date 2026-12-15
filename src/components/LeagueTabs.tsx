"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { CalendarDays, Home, ListOrdered, Shield, Trophy } from "lucide-react";

export function LeagueTabs({ slug }: { slug: string }) {
  const pathname = usePathname();
  const base = `/l/${slug}`;
  const tabs = [
    { href: base, label: "Overview", icon: Home },
    { href: `${base}/matches`, label: "Matches", icon: CalendarDays },
    { href: `${base}/table`, label: "Table", icon: ListOrdered },
    { href: `${base}/stats`, label: "Stats", icon: Trophy },
    { href: `${base}/teams`, label: "Teams", icon: Shield },
  ];
  const isActive = (href: string) => (href === base ? pathname === base : pathname.startsWith(href));

  return (
    <>
      {/* Tablet / desktop: text tabs on a white bar */}
      <nav className="sticky top-0 z-40 hidden border-b border-concrete bg-paper/95 backdrop-blur md:block" aria-label="League sections">
        <div className="mx-auto flex max-w-[1440px] gap-8 px-12">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={clsx(
                "relative py-4 text-base font-medium transition",
                isActive(t.href) ? "text-obsidian" : "text-steel hover:text-obsidian",
              )}
            >
              {t.label}
              {isActive(t.href) && <span className="absolute inset-x-0 -bottom-px h-0.5 bg-obsidian" />}
            </Link>
          ))}
        </div>
      </nav>

      {/* Phone: thumb-friendly bottom bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-50 border-t border-concrete bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
        aria-label="League sections"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {tabs.map((t) => {
            const active = isActive(t.href);
            const Icon = t.icon;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={clsx("flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium", active ? "text-obsidian" : "text-faint")}
              >
                <Icon className="size-[22px]" strokeWidth={active ? 2.2 : 1.6} />
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
