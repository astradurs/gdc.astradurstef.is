# GDC

GDC is a dinner club web app (Icelandic UI). Members sign in, browse upcoming
dinner events, register for an event or join its waitlist, and keep track of
restaurants. Event content is managed in Sanity; registrations, users and
restaurants live in Postgres.

## Stack

- Next.js 15 (App Router) with React 18 and TypeScript
- Sanity (embedded Studio at `/studio`) for events
- Prisma + Postgres for users, registrations, waitlists and restaurants
- WorkOS AuthKit for authentication
- Tailwind CSS, shadcn/ui and lucide icons, `next-themes` for dark mode
- bun as the package manager

## Getting started

```bash
bun install        # also runs `prisma generate`
cp .env.example .env.local   # then fill in the values
bun dev
```

Open [http://localhost:3000](http://localhost:3000).

Other scripts: `bun run build`, `bun start`, `bun run lint`.

## Environment variables

See `.env.example` for the full list (names only). In short:

- Sanity: `NEXT_PUBLIC_SANITY_PROJECT_ID`, `NEXT_PUBLIC_SANITY_DATASET`,
  `NEXT_PUBLIC_SANITY_API_VERSION`, `SANITY_API_READ_TOKEN`
- WorkOS: `WORKOS_API_KEY`, `WORKOS_CLIENT_ID`, `WORKOS_COOKIE_PASSWORD`,
  `NEXT_PUBLIC_WORKOS_REDIRECT_URI` (must end in `/callback`)
- Webhook secrets: `WORKOS_WEBHOOK_SECRET` (WorkOS → `/api/user`) and
  `SANITY_REVALIDATE_SECRET` (Sanity → `/api/revalidate`). Both routes reject
  unsigned requests and return 500 if their secret is unset.
- Postgres: `POSTGRES_PRISMA_URL` and `POSTGRES_URL_NON_POOLING` are used by
  Prisma; the other `POSTGRES_*` variables are not used by the app
- `HOST`: public base URL of the app

## Database scripts

The `db:*` scripts load `.env.development.local` through the `dotenv` CLI and
run Prisma against the schema in `prisma/schema.prisma`:

| Script | What it does |
| --- | --- |
| `bun run db:pull` | Introspect the database into the schema |
| `bun run db:push` | Push the schema without creating a migration |
| `bun run db:generate` | Generate the Prisma client |
| `bun run db:migrate:dev` | Create and apply a migration |
| `bun run db:migrate:reset` | Reset the database and reapply migrations |
| `bun run db:migrate:introspect` | Create a migration named `introspected_change` |
| `bun run db:seed` | Run the seed script |
| `bun run studio` | Open Prisma Studio |

## Deployment

Not deployed anywhere at the moment. The host, and possibly the framework and
data layer, are being decided in
[#16](https://github.com/astradurs/gdc.astradurstef.is/issues/16).

`bun run build` runs `prisma generate` before `next build`.
