"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { ArrowUpRight } from "lucide-react";

export function ManageTabs({ id, slug }: { id: string; slug: string }) {
  const pathname = usePathname();
  const base = `/manage/l/${id}`;
  const tabs = [
    { href: base, label: "Schedule & results" },
    { href: `${base}/teams`, label: "Teams" },
    { href: `${base}/news`, label: "News" },
    { href: `${base}/settings`, label: "Settings" },
  ];
  return (
    <nav className="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className={clsx("chip", (t.href === base ? pathname === base : pathname.startsWith(t.href)) && "chip-active")}>
          {t.label}
        </Link>
      ))}
      <Link href={`/l/${slug}`} className="ml-2 inline-flex shrink-0 items-center gap-1 text-sm font-medium underline underline-offset-4">
        Public page <ArrowUpRight className="size-4" />
      </Link>
    </nav>
  );
}
