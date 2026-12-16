import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { sealData, unsealData } from "iron-session";

export type SessionData = { userId?: string };

const COOKIE_NAME = "pitchos_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function password() {
  const p = process.env.SESSION_PASSWORD;
  if (!p || p.length < 32) throw new Error("SESSION_PASSWORD must be set (32+ characters)");
  return p;
}

export async function getSession(): Promise<SessionData> {
  const cookie = (await cookies()).get(COOKIE_NAME)?.value;
  if (!cookie) return {};
  // Unsealing checks the cookie's expiry against the current time. io() marks that as
  // request-time work, so Next.js doesn't treat it as a timestamp baked into a prerender.
  await io();
  try {
    return await unsealData<SessionData>(cookie, { password: password(), ttl: MAX_AGE });
  } catch {
    return {};
  }
}

export async function setSession(data: SessionData) {
  const sealed = await sealData(data, { password: password(), ttl: MAX_AGE });
  (await cookies()).set(COOKIE_NAME, sealed, {
    httpOnly: true,
    // COOKIE_SECURE=false lets sign-in work over plain http on a home network (self-hosting).
    secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === "true" : process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE_NAME);
}
