# GDC

Dinner club web app, with an Icelandic UI. Members sign in with a passkey, see
upcoming events and sign up for them. It's invite only: there is no public sign-up.

## Stack

- TanStack Start (React 19, TypeScript) on Cloudflare Workers
- D1 through Drizzle, and R2 for event images
- Better Auth, passkeys only
- Tailwind CSS 4 and shadcn/ui
- bun as the package manager

## Getting started

```bash
bun install
cp .dev.vars.example .dev.vars   # fill in BETTER_AUTH_SECRET
bun run db:migrate
bun run admin-link you@example.com "Your Name"
bun dev
```

Open the link that `admin-link` prints to create your passkey. The database and
images are local, under `.cloudflare/state`.

| Command | What it does |
| --- | --- |
| `bun run test` | Tests, run in the Workers runtime against a local D1 |
| `bun run typecheck` | Generates binding types, then checks types |
| `bun run db:generate` | Writes a migration after you change `src/db` |

## How invites work

- **Shared link:** lists members who have no passkey yet; you pick your name and
  create one. Expires after 14 days, can be switched off, and never lists admins.
- **Personal link:** for one member, works once, expires after 7 days. Use it for
  new members and lost devices.
- **Wrong claim:** "Losa" on the admin page removes the member's passkeys, signs
  them out and frees the name.
- **Locked out yourself:** run `admin-link` again.

The rules live in `src/lib/invites.server.ts`.

## Good to know

- Passkeys are tied to the domain in `BETTER_AUTH_URL`. Changing the domain means
  everyone needs a new link.
- The Workers runtime has no Icelandic locale data. Use `formatDate`, not
  `toLocaleString("is-IS")`.
- `src/lib/import.ts` copies members from WorkOS and events from Sanity. Delete it
  after the move.

## Deployment

Not deployed yet. See [#15](https://github.com/astradurs/gdc.astradurstef.is/issues/15).
