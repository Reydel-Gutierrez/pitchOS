import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { ManageTabs } from "@/components/ManageTabs";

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
  const league = await db.query.leagues.findFirst({ where: eq(schema.leagues.id, id) });
  if (!league) return null;
  return (
    <div className="mb-10">
      <p className="text-steel">Season {league.season}</p>
      <h1 className="display mt-2 text-4xl md:text-6xl">{league.name}</h1>
      <ManageTabs id={league.id} slug={league.slug} />
    </div>
  );
}
