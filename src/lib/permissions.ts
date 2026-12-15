import type { LeagueRole } from "@/db/schema";

/**
 * Permission levels inside one league. A user's level comes from their
 * league_members row; platform admins rank above every league role.
 */
export const LEVEL = { scorekeeper: 1, manager: 2, owner: 3, admin: 4 } as const;
export type Level = keyof typeof LEVEL;

/** What each kind of action needs. Every server action declares one of these. */
export const NEEDS = {
  score: "scorekeeper", // live scores, goals and cards
  manage: "manager", // schedule, teams, players, news, seasons
  own: "owner", // league settings, branding, staff
  platform: "admin", // create/delete leagues, users
} as const satisfies Record<string, Level>;

export function allows(have: LeagueRole | "admin" | null | undefined, need: Level): boolean {
  if (!have) return false;
  return LEVEL[have] >= LEVEL[need];
}

export const ROLE_LABEL: Record<LeagueRole | "admin", string> = {
  admin: "Platform admin",
  owner: "Owner",
  manager: "Manager",
  scorekeeper: "Scorekeeper",
};
