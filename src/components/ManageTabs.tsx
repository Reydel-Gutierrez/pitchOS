"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { ArrowUpRight } from "lucide-react";

const RANK = { scorekeeper: 1, manager: 2, owner: 3, admin: 4 } as const;

export function ManageTabs({ id, slug, role }: { id: string; slug: string; role: keyof typeof RANK }) {
  const pathname = usePathname();
  const base = `/manage/l/${id}`;
  const tabs = [
    { href: base, label: "Schedule & results", min: 1 },
    { href: `${base}/seasons`, label: "Seasons & divisions", min: 2 },
    { href: `${base}/teams`, label: "Teams", min: 2 },
    { href: `${base}/news`, label: "News", min: 2 },
    { href: `${base}/staff`, label: "Staff", min: 3 },
    { href: `${base}/settings`, label: "Branding & settings", min: 3 },
  ].filter((t) => RANK[role] >= t.min);
  return (
    <nav className="no-scrollbar -mx-5 mt-6 flex items-center gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className={clsx("chip", (t.href === base ? pathname === base : pathname.startsWith(t.href)) && "chip-active")}>
          {t.label}
        </Link>
      ))}
      <Link href={`/${slug}`} className="ml-2 inline-flex shrink-0 items-center gap-1 text-sm font-medium underline underline-offset-4">
        Public page <ArrowUpRight className="size-4" />
      </Link>
    </nav>
  );
}
