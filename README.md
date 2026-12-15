# Financare

A personal money manager. Track accounts, record income, outcome, and transfers, plan recurring and one-time payments, and get reminders before they are due. All amounts are in IDR (whole numbers).

This repository holds the whole product:

| Folder                 | What it is                                        | Stack                                                                                     |
| ---------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| [`server`](server)     | REST API, scheduler endpoints, reminders          | Bun, Express 5, Drizzle ORM, PostgreSQL, zod, Cloudinary                                  |
| [`app`](app)           | Mobile app (iOS and Android)                      | Expo, React Native, Expo Router, NativeWind, TanStack Query                               |
| [`web`](web)           | Web app, mirrors the mobile app                   | SvelteKit (SPA mode), Svelte 5, Tailwind CSS v4, shadcn-svelte, LayerChart                |
| [`prd`](prd)           | Product docs: user flow, endpoints, ERD, design   | Markdown                                                                                  |
| [`design`](design)     | Design assets                                     |                                                                                           |

## Features

- **Accounts:** bank, e-wallet, and cash. Archive instead of delete, and choose whether each one counts toward the total balance.
- **Transactions:** income, outcome, and transfer with categories, tags, location, notes, item lines, up to 5 receipt photos, and templates. Deleted transactions stay in the trash for 30 days.
- **Plans:** recurring plans (optionally auto-recorded) and one-time plans, with reminders on the due day and 1, 3, or 7 days before.
- **Dashboard:** total balance, accounts, month summary, items that need attention, upcoming plans, and recent transactions.
- **Statistics:** period summary with comparison to the previous period, outcome by category, and a monthly income and outcome trend.
- **Profile:** timezone, hide balance, appearance, reminder time and quiet hours, push and email notifications, password and sessions, categories, and trash.

Balances are always computed from transactions (initial balance plus income, minus outcome, plus or minus transfers). Dates are stored in UTC and shown in the user's timezone.

## Getting started

You need [Bun](https://bun.com) and a PostgreSQL database. The mobile app also needs the Expo tooling and an iOS simulator or Android emulator.

### 1. Server

```bash
cd server
bun install
cp .env.example .env
```

Fill in `.env`. The variables are:

| Variable                                                      | Purpose                                              |
| ------------------------------------------------------------- | ---------------------------------------------------- |
| `NODE_ENV`, `PORT`                                            | Runtime mode and port                                |
| `DATABASE_URL`                                                | PostgreSQL connection string                         |
| `JWT_ACCESS_SECRET`                                           | Signs access tokens                                  |
| `ACCESS_TOKEN_TTL_MINUTES`, `REFRESH_TOKEN_TTL_DAYS`          | Token lifetimes                                      |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Receipt photo storage                       |
| `WEB_ORIGINS`                                                 | Comma-separated origins allowed to call the API from the web app |
| `COOKIE_SAME_SITE`, `COOKIE_DOMAIN`                           | Refresh cookie settings for the web app              |
| `CRON_SECRET`                                                 | Protects the internal cron endpoints                 |
| `FCM_SERVICE_ACCOUNT`                                         | Push notifications                                   |
| `RESEND_API_KEY`, `MAIL_FROM`, `APP_RESET_URL`                | Email fallback and password reset                    |

Then apply the migrations and start the server:

```bash
bun run db:migrate
bun run dev
```

Other scripts: `bun run typecheck`, `bun run build:bun`, `bun run start`, `bun run db:generate`, and `bun run db:studio`.

#### Tests

The tests run against a real PostgreSQL on port `54329`, in a cluster kept in `server/.pgtest` that does not touch any other database on your machine. It needs PostgreSQL 18 (`brew install postgresql@18`). Never point `.env.test` at a development or production database.

```bash
bun run db:test:start
bun run db:test:migrate
bun run test
bun run db:test:stop
```

### 2. Web app

```bash
cd web
bun install
cp .env.example .env
bun run dev
```

`API_URL` in `.env` must be the full API base URL, for example `http://localhost:8000/api/v1`. It is baked in at build time, so rebuild after changing it. The dev server runs at `http://localhost:5173`, so add that origin to `WEB_ORIGINS` on the server.

Other scripts: `bun run check` (type check), `bun run build`, `bun run lint`, and `bun run format`.

### 3. Mobile app

```bash
cd app
bun install
```

Create `app/.env.local` with `EXPO_PUBLIC_API_URL` set to the API base URL your device or emulator can reach. Then:

```bash
bun run ios
bun run android
```

## How authentication works

The API returns a short-lived access token and a rotating refresh token.

- **Mobile:** both tokens are stored in the device's secure storage.
- **Web:** the access token lives in memory only. The refresh token is an HttpOnly cookie, and the web app sends `X-Client: web` and `X-Requested-With: fetch` with every request.

Because the refresh cookie is `SameSite=Strict` by default, the web app and the API should share the same site, for example `app.example.com` and `api.example.com`. If they are on different sites, set `COOKIE_SAME_SITE=none` on the server. Some browsers, such as Safari, still block third-party cookies in that case.

## Deployment

The server ships with a [`vercel.json`](server/vercel.json) that schedules the daily cron endpoint (`/api/v1/internal/cron/daily`). Requests to it must carry `CRON_SECRET`. Run `bun run db:migrate` against the target database before deploying a release that adds migrations.

The web app builds with `bun run build`. It currently uses `adapter-auto`, so pick an adapter for your host. Because it runs as a single-page app, a static adapter works.

## Documentation

The product documents live in [`prd`](prd):

- [`user_flow.md`](prd/user_flow.md): screens and flows
- [`endpoint.md`](prd/endpoint.md): API endpoints
- [`erd.md`](prd/erd.md): database design
- [`design.md`](prd/design.md): visual design

## Conventions

- Code has no comment lines.
- Test text and documentation are in English.
- IDs are prefixed strings, such as `USR001` and `TRANS001`.
