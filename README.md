# REYS Soccer League Management System

Created by **Reydel Gutierrez**.


REYS (short for REYS Soccer League Management System) is a soccer league hosting and management platform. It was first built under the working name PitchOS. It is fast and phone-first. Visitors see live scores, fixtures, standings, stats, teams and squads without an account. Managers run match day from their phone. Admins manage everything.

## Who can do what

Every league gets its own page at `/<league-slug>` with its name, logo, banner and color, plus a small "Powered by REYS" credit. The home page lists and searches every league.

| Role | Scope | Can |
| --- | --- | --- |
| Visitor | Everything public | Live scores, fixtures, results, tables, stats, teams, squads, news and past seasons, with no account |
| Fan | Their own account | Follow any number of leagues and teams; "My REYS" shows their live, next and last matches |
| Scorekeeper | One league | Live scores, goals and cards on match day |
| Manager | One league | Plus seasons, competitions, divisions, teams, squads, schedules, news |
| Owner | One league | Plus staff, branding (logo, banner, color, address) and settings |
| Platform admin | All leagues | Everything, plus creating and deleting leagues and managing every user |

League roles are stored per league, so one person can own one league and keep score in another. Every page and server action loads the record first and checks the user's role in *that record's* league, so a form id from one league can never touch another. `npm run test:isolation` checks this against a running server.

Seasons keep their history: each season has competitions (a league table or a cup), each competition has divisions, and teams are placed in a division per season. Public pages switch seasons with `?season=<slug>`.

Goals can carry an assist, and players can have a headshot (camera button on the team's squad in the league office). The demo players use AI-generated placeholder headshots from `scripts/seed-assets/players`. Uploaded logos, banners, crests and photos are stored in the database (PNG, JPEG, WebP or GIF up to 2 MB) and served from `/media/<id>`, so no extra storage account is needed.

## Run it locally

```bash
npm install
cp .env.example .env.local      # then set SESSION_PASSWORD (openssl rand -hex 32)
npm run setup                   # creates the database and a demo league
npm run dev                     # http://localhost:3000
```

The demo seed creates four leagues (Tamiami Sunday League is the realistic one, with plain club badges in `scripts/seed-assets/teams` and a few real-looking photos) and five local logins, all listed in `scripts/seed.mts`: a platform admin, a league owner, a manager, a scorekeeper and a fan. Change or remove them before going live, or set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. Run `npm run db:migrate` after pulling schema changes, and `npm run db:seed -- --force` to wipe and reseed.

Every match can carry a YouTube link (live stream or replay). Scorekeepers and managers paste it on the match page in the league office; the public match page embeds it, the league home shows a "Watch live" button on the featured game, and "Link not ready yet" when there is none.

To start with an empty site instead of the demo: run `npm run db:migrate`, then create your admin with the seed variables and delete the demo leagues from Branding & settings.

## Deploy (Vercel + Turso, both have free tiers)

1. Create a Turso database, and copy its `libsql://` URL and an auth token.
2. Set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` locally, then run `npm run db:migrate` and `npm run db:seed` once against it.
3. Import the repo in Vercel, and add `SESSION_PASSWORD`, `DATABASE_URL`, `DATABASE_AUTH_TOKEN` and `NEXT_PUBLIC_SITE_NAME` as environment variables.

## Stack

Next.js 16 (App Router, Cache Components), Tailwind CSS 4, Drizzle ORM on libSQL/SQLite, iron-session cookies, bcrypt passwords.

Public pages are cached and tagged per league; every manager action invalidates the tag, so scores and tables update instantly for everyone. All authorization is enforced on the server in each page and action.

## Design

Monochrome gallery style: white pages, black type, hairline dividers, pill buttons, square cards, no shadows. The only color on screen comes from the clubs' own colors (generated crests and team pages), plus a red live marker.

## Credits

REYS was created by Reydel Gutierrez. © 2026 Reydel Gutierrez. All rights reserved.
