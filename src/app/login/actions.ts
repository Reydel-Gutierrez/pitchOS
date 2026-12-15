"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema } from "@/db";
import { clearSession, getSession, setSession } from "@/lib/session";
import { str, type ActionState } from "@/lib/actions-util";

export async function login(_: ActionState, fd: FormData): Promise<ActionState> {
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  if (!email || !password) return { error: "Enter your email and password." };
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  // Always compare to keep timing similar whether or not the user exists.
  const ok = await bcrypt.compare(password, user?.passwordHash ?? "$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv");
  if (!user || !ok) return { error: "That email and password don't match." };
  await setSession({ userId: user.id });
  redirect(user.role === "fan" ? "/account" : "/manage");
}

const signupSchema = z.object({
  name: z.string().min(2, "Enter your name.").max(60),
  email: z.email("Enter a valid email."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export async function signup(_: ActionState, fd: FormData): Promise<ActionState> {
  const parsed = signupSchema.safeParse({ name: str(fd, "name"), email: str(fd, "email").toLowerCase(), password: str(fd, "password") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const exists = await db.query.users.findFirst({ where: eq(schema.users.email, parsed.data.email) });
  if (exists) return { error: "An account with that email already exists. Try signing in." };
  const [user] = await db
    .insert(schema.users)
    .values({ name: parsed.data.name, email: parsed.data.email, passwordHash: await bcrypt.hash(parsed.data.password, 10), role: "fan" })
    .returning();
  await setSession({ userId: user.id });
  redirect("/account");
}

export async function logout() {
  await clearSession();
  redirect("/");
}

export async function setFavoriteTeam(_: ActionState, fd: FormData): Promise<ActionState> {
  const { userId } = await getSession();
  if (!userId) redirect("/login");
  const teamId = str(fd, "teamId") || null;
  await db.update(schema.users).set({ favoriteTeamId: teamId }).where(eq(schema.users.id, userId));
  return { ok: "Saved your team." };
}

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const { userId } = await getSession();
  if (!userId) redirect("/login");
  const current = str(fd, "current");
  const next = str(fd, "next");
  if (next.length < 8) return { error: "New password must be at least 8 characters." };
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: "Current password is incorrect." };
  await db.update(schema.users).set({ passwordHash: await bcrypt.hash(next, 10) }).where(eq(schema.users.id, userId));
  return { ok: "Password updated." };
}
