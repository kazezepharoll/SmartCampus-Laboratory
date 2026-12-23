# Smart Campus Lab

A web app for running a university laboratory: live room conditions, bookings, research projects and the people behind them. Built for Cavendish University Zambia.

This is version 2, a full rebuild of a 2021 HTML prototype. The original is kept on the [`master`](../../tree/master) branch.

## What it does

- **Live lab.** A floor plan showing temperature, humidity, CO₂, power and people in every room, refreshed every five seconds, with history charts and alerts.
- **Controls.** Lights, air conditioning and door locks, by hand or automatically.
- **Rooms and bookings.** Requests, approval and protection against double booking.
- **Research.** Proposals go to the team manager, then the director. An approved proposal becomes a project with products and reports.
- **Administration.** Accounts, teams, room access, an activity log, ministry constraints, news and a public contact page.

The room devices are **simulated**. The simulation reacts to bookings, time of day and the controls. Real boards can replace simulated sensors one at a time: see [docs/hardware.md](docs/hardware.md).

## Run it

You need Node.js 20.9 or newer. There is no database to install.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and sign in with a demo account. The sign-in page lists them, and the password is `campus-demo`. Data is kept in `.data/`. Delete that folder to start again.

| Role | Main tasks |
| --- | --- |
| Administrator | Accounts, rooms, room access, devices, activity log |
| Director | Decides proposals and room requests, runs projects, publishes posts |
| Vice Rector | Publishes posts, follows projects and reports |
| Team Manager | Manages the team's researchers, reviews proposals, runs projects |
| Resource Manager | Approves bookings, manages rooms and devices |
| Researcher | Submits proposals, products and reports, books rooms |
| Ministerial Agent | Sets constraints, reads all reports |

Permissions are defined in one place, `src/lib/roles.ts`.

## Put it online

Use one long-running Node.js server and a PostgreSQL database. Serverless hosting won't work well, because the lab monitor runs in the background. Copy the settings from `.env.example`:

- `DATABASE_URL`: the PostgreSQL connection string
- `SESSION_SECRET`: at least 32 random characters
- `ADMIN_EMAIL` and `ADMIN_PASSWORD`: the first administrator

```bash
npm run build
npm start
```

Tables are created and updated at startup. Demo accounts are not created in production unless you set `SEED_DEMO=true`. Run a single instance: sign-in limits and the simulation are kept per server.

## Develop

```bash
npm test             # permissions and simulation
npm run typecheck
npm run lint
npm run db:generate  # after changing src/db/schema.ts
```

The photos and logo in `src/assets` come from the 2021 version. Some are stock images, so confirm you hold a license for each one before putting the site online.

Built with Next.js, TypeScript, Tailwind CSS, Drizzle ORM and PostgreSQL. The embedded development database is PGlite. The university name and time zone are set in `src/lib/site.ts`.
