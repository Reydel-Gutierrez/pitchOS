"use client";

import { usePathname } from "next/navigation";

/** The league home gets the full editorial hero; every sub-page gets the compact band so content starts higher. */
export function HeroSwitch({ slug, full, compact }: { slug: string; full: React.ReactNode; compact: React.ReactNode }) {
  const pathname = usePathname();
  return <>{pathname === `/${slug}` ? full : compact}</>;
}
