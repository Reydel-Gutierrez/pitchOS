import Link from "next/link";
import { Suspense } from "react";
import { CREATOR, Logo, LogoMark, SITE_FULL_NAME } from "@/components/Logo";
import { UserMenu } from "@/components/UserMenu";

/** REYS-branded chrome for the platform: home, search, sign in, account and the league office. */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-paper pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:px-12">
          <Logo full />
          <nav className="hidden items-center gap-8 text-base font-medium md:flex">
            <Link href="/" className="hover:text-steel">Leagues</Link>
          </nav>
          <Suspense fallback={<div className="h-9 w-16" />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>
      {children}
      <footer className="mt-16 border-t border-concrete">
        <div className="mx-auto max-w-[1440px] px-5 pb-28 pt-10 text-sm text-steel md:px-12 md:pb-12">
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <p className="flex items-center gap-2 text-obsidian">
              <LogoMark className="size-5" /> <span className="font-medium">{SITE_FULL_NAME}</span>
            </p>
            <p>Created by {CREATOR}. © 2026</p>
          </div>
        </div>
      </footer>
    </>
  );
}
