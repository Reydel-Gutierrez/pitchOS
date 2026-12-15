"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { getSession } from "@/lib/session";

export async function toggleFollow(fd: FormData) {
  const { userId } = await getSession();
  if (!userId) redirect("/login");
  const kind = String(fd.get("kind"));
  const targetId = String(fd.get("targetId"));
  if (kind !== "league" && kind !== "team") return;
  // The target must exist; follows never reveal anything that isn't public.
  const exists =
    kind === "league"
      ? await db.query.leagues.findFirst({ where: eq(schema.leagues.id, targetId) })
      : await db.query.teams.findFirst({ where: eq(schema.teams.id, targetId) });
  if (!exists) return;
  const where = and(eq(schema.follows.userId, userId), eq(schema.follows.kind, kind), eq(schema.follows.targetId, targetId));
  const hit = await db.query.follows.findFirst({ where });
  if (hit) await db.delete(schema.follows).where(where);
  else await db.insert(schema.follows).values({ userId, kind, targetId });
  refresh();
}
