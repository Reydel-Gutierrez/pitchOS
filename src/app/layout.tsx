import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Inter, Jost } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { CREATOR, Logo, SITE_NAME } from "@/components/Logo";
import { UserMenu } from "@/components/UserMenu";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jost = Jost({ subsets: ["latin"], weight: ["500"], variable: "--font-jost" });

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: "PitchOS hosts soccer leagues: live scores, fixtures, standings, stats and league management.",
  authors: [{ name: "Reydel Gutierrez" }],
  creator: "Reydel Gutierrez",
  applicationName: SITE_NAME,
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${jost.variable}`}>
      <body className="font-sans antialiased">
        <header className="bg-paper pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:px-12">
            <Logo />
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
              <p>{SITE_NAME}: soccer league hosting and management.</p>
              <p>Created by {CREATOR}. © 2026</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
