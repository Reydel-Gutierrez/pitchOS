import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { Check, Plus } from "lucide-react";
import { clsx } from "clsx";
import { db, schema } from "@/db";
import { getCurrentUser } from "@/lib/auth";
import { toggleFollow } from "@/app/follow-actions";

/** Follow / Following pill. Reads the session, so render it inside <Suspense>. */
export async function FollowButton({ kind, targetId, inverse = false }: { kind: "league" | "team"; targetId: string; inverse?: boolean }) {
  const user = await getCurrentUser();
  const cls = (on: boolean) =>
    clsx(
      "btn btn-sm",
      inverse
        ? on ? "bg-paper text-obsidian hover:bg-paper/80" : "border border-paper/50 text-paper hover:border-paper"
        : on ? "bg-obsidian text-paper hover:bg-obsidian/75" : "border border-concrete text-obsidian hover:border-obsidian",
    );
  if (!user)
    return (
      <Link href="/login" className={cls(false)}>
        <Plus className="size-4" /> Follow
      </Link>
    );
  const on = !!(await db.query.follows.findFirst({
    where: and(eq(schema.follows.userId, user.id), eq(schema.follows.kind, kind), eq(schema.follows.targetId, targetId)),
  }));
  return (
    <form action={toggleFollow}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="targetId" value={targetId} />
      <button className={cls(on)} aria-pressed={on}>
        {on ? <Check className="size-4" /> : <Plus className="size-4" />}
        {on ? "Following" : "Follow"}
      </button>
    </form>
  );
}
