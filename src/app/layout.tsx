import type { Metadata, Viewport } from "next";
import { Inter, Jost } from "next/font/google";
import "./globals.css";
import { SITE_FULL_NAME, SITE_NAME } from "@/components/Logo";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jost = Jost({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-jost" });

export const metadata: Metadata = {
  // Absolute links for share images (og:image). Set SITE_URL in production, e.g. https://reysleague.com.
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: SITE_FULL_NAME, template: `%s · ${SITE_NAME}` },
  description: "REYS Soccer League Management System: live scores, fixtures, standings, stats and league management for amateur soccer leagues.",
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
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
