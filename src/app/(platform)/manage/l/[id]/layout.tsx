import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCurrentUser, leagueRole } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/permissions";
import { ManageTabs } from "@/components/ManageTabs";
import { LeagueMark } from "@/components/LeagueMark";

export default function ManageLeagueLayout({ children, params }: LayoutProps<"/manage/l/[id]">) {
  return (
    <div>
      <Suspense fallback={<div className="h-24" />}>
        <Header params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function Header({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getCurrentUser();
  const league = await db.query.leagues.findFirst({ where: eq(schema.leagues.id, id) });
  if (!league || !user) return null;
  const role = await leagueRole(user, league.id);
  if (!role) return null;
  return (
    <div className="mb-10">
      <div className="flex items-center gap-4 md:gap-6">
        <LeagueMark league={league} className="size-14 md:size-20" />
        <div className="min-w-0">
          <p className="text-steel">{ROLE_LABEL[role]}</p>
          <h1 className="display mt-1 text-4xl md:text-6xl">{league.name}</h1>
        </div>
      </div>
      <ManageTabs id={league.id} slug={league.slug} role={role} />
    </div>
  );
}
