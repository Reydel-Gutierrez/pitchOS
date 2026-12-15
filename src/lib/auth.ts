import "server-only";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { LeagueRole } from "@/db/schema";
import { getSession } from "./session";
import { allows, NEEDS } from "./permissions";

export type CurrentUser = { id: string; name: string; email: string; role: "admin" | "user" };

/** Returns the signed-in user, or null. Reads cookies: call inside a Suspense boundary. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const { userId } = await getSession();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function memberships(userId: string) {
  return db.select().from(schema.leagueMembers).where(eq(schema.leagueMembers.userId, userId));
}

/** Platform admins, or anyone holding a role in at least one league. */
export async function requireStaff(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role === "admin") return user;
  if (!(await memberships(user.id)).length) redirect("/account");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/manage");
  return user;
}

/** The user's effective role in a league: "admin" for platform admins, else their league role or null. */
export async function leagueRole(user: CurrentUser, leagueId: string): Promise<LeagueRole | "admin" | null> {
  if (user.role === "admin") return "admin";
  const row = await db.query.leagueMembers.findFirst({
    where: and(eq(schema.leagueMembers.leagueId, leagueId), eq(schema.leagueMembers.userId, user.id)),
  });
  return row?.role ?? null;
}

/**
 * The one gate every staff action goes through. `leagueId` must come from the
 * database record being changed, never from the request.
 */
export async function authorize(leagueId: string, need: keyof typeof NEEDS = "manage") {
  const user = await requireUser();
  const role = await leagueRole(user, leagueId);
  if (!allows(role, NEEDS[need])) redirect("/manage");
  return { user, role: role! };
}
