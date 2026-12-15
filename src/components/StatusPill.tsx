import type { Match } from "@/db/schema";
import { clsx } from "clsx";

export function StatusPill({ status, className }: { status: Match["status"]; className?: string }) {
  if (status === "live")
    return (
      <span className={clsx("inline-flex items-center gap-1.5 rounded-full bg-live px-2.5 py-0.5 text-xs font-medium text-paper", className)}>
        <span className="size-1.5 rounded-full bg-paper animate-pulse-live" />
        Live
      </span>
    );
  if (status === "finished")
    return <span className={clsx("rounded-full bg-obsidian px-2.5 py-0.5 text-xs font-medium text-paper", className)}>Full time</span>;
  if (status === "postponed")
    return <span className={clsx("rounded-full border border-obsidian px-2.5 py-0.5 text-xs font-medium text-obsidian", className)}>Postponed</span>;
  return null;
}
