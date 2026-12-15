import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Manage" };
export const instant = false;

export default function ManageLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="bg-obsidian text-paper">
        <div className="no-scrollbar mx-auto flex max-w-[1440px] items-center gap-6 overflow-x-auto whitespace-nowrap px-5 py-3 text-sm md:px-12">
          <span className="font-medium text-paper/60">League office</span>
          <Link href="/manage" className="font-medium hover:text-paper/70">Dashboard</Link>
          <Suspense fallback={null}>
            <AdminLinks />
          </Suspense>
        </div>
      </div>
      <main className="mx-auto max-w-[1440px] px-5 pb-24 pt-10 md:px-12">
        <Suspense fallback={<div className="h-60 animate-pulse bg-mist" />}>{children}</Suspense>
      </main>
    </>
  );
}

async function AdminLinks() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return null;
  return (
    <Link href="/manage/users" className="font-medium hover:text-paper/70">
      Users &amp; permissions
    </Link>
  );
}
