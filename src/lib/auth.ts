import "server-only";
import { redirect } from "next/navigation";
import { eq, and } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSession } from "./session";

export type Role = "admin" | "manager" | "fan";
export type CurrentUser = { id: string; name: string; email: string; role: Role; favoriteTeamId: string | null };

/** Returns the signed-in user, or null. Reads cookies: call inside a Suspense boundary. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const { userId } = await getSession();
  if (!userId) return null;
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!user) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role, favoriteTeamId: user.favoriteTeamId };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireStaff(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role === "fan") redirect("/");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/manage");
  return user;
}

export async function canManageLeague(user: CurrentUser, leagueId: string): Promise<boolean> {
  if (user.role === "admin") return true;
  if (user.role !== "manager") return false;
  const row = await db.query.leagueManagers.findFirst({
    where: and(eq(schema.leagueManagers.leagueId, leagueId), eq(schema.leagueManagers.userId, user.id)),
  });
  return !!row;
}

/** Throws (redirects) unless the current user may manage this league. Use in every manager action. */
export async function requireLeagueAccess(leagueId: string): Promise<CurrentUser> {
  const user = await requireStaff();
  if (!(await canManageLeague(user, leagueId))) redirect("/manage");
  return user;
}
