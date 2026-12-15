# PitchOS

Created by **Reydel Gutierrez**.


PitchOS is a soccer league hosting and management platform. It is fast and phone-first. Visitors see live scores, fixtures, standings, stats, teams and squads without an account. Managers run match day from their phone. Admins manage everything.

## Who can do what

| Role | Can |
| --- | --- |
| Visitor (no account) | See everything public: live scores, fixtures, results, table, top scorers, teams, squads, news |
| Fan (optional account) | Pick a favorite team, shown on their account page |
| Manager | For their assigned leagues: generate the schedule, add or edit matches, live score with one tap, goals and cards, teams, squads, news, league settings |
| Admin | Everything, plus creating and deleting leagues, adding users, changing roles, assigning managers |

## Run it locally

```bash
npm install
cp .env.example .env.local      # then set SESSION_PASSWORD (openssl rand -hex 32)
npm run setup                   # creates the database and a demo league
npm run dev                     # http://localhost:3000
```

The demo seed creates two local logins (see `scripts/seed.mts`): an admin and a manager. Change or remove them before going live, or set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. Run `npm run db:seed -- --force` to wipe and reseed.

To start with an empty site instead of the demo: run `npm run db:migrate`, then create your admin with the seed variables and delete the demo league from Settings.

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

PitchOS was created by Reydel Gutierrez. © 2026 Reydel Gutierrez. All rights reserved.
