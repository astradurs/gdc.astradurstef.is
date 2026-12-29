# Research result: stack picked

Status: both spikes ran the event and waitlist slice in the local Workers runtime (2026-12-29). Spike A was then extended to replace WorkOS and Sanity as well.
**Not yet checked:** a real phone or laptop passkey (tested with virtual ones), and a `workers.dev` deploy (no Cloudflare account set up).

## Decision
Picked by the owner on 2026-12-29: TanStack Start + Drizzle + D1 on Cloudflare Workers, with:
- **Sign-in:** passkeys through Better Auth, invite only. No passwords, no WorkOS.
- **Domain:** probably `gdc.astradurstef.is`. Confirm before anyone creates a real passkey, since passkeys are tied to it.
- **Events:** a table in D1 with a small admin form, Markdown text, images in R2. No Sanity.

A live waitlist (as in spike B) would need a small Durable Object; that combination has not been spiked.

## How invites work
- **Shared link:** shows the names of members without a passkey; you pick yours and create one. Expires after 14 days, can be switched off, never lists admins.
- **Personal link:** single use, 7 days. For new members and lost devices.
- An admin can reset a wrong claim, which removes the passkeys and signs that person out.
- Known limit: until a name is claimed, anyone with the shared link can take it. The admin page shows who has claimed and when.
- `scripts/admin-link.mjs` is the way in for the first admin, and the way back in.

Checked in a browser: two people racing for one name (one wins), used and switched-off links, claiming an admin through the shared link, members reaching admin pages or making themselves admin.

## Desk check
| Candidate | Result |
| --- | --- |
| TanStack Start 1.170 | Spiked. WorkOS publishes `@workos/authkit-tanstack-react-start` 0.12 (Dec 2026). |
| RedwoodSDK 1.7 | Spiked as the fun one. No WorkOS package found. |
| React Router 8.5 | Viable, with a maintained WorkOS package. Skipped: too similar to TanStack Start to teach us much. |
| SvelteKit 3.7 | Not picked. The WorkOS package was last released in April 2026, and `@sanity/svelte-loader` only accepts SvelteKit 2. UI would be rewritten. |
| SolidStart 2.2 | Not picked. No WorkOS package checked or found; UI would be rewritten. |
| Next.js via vinext 1.4 | Viable fallback. Its README says to use it in production "with caution". |
| Prisma 8 | Not tested. Its latest D1 and Neon adapters on npm are still 7.10. |

## Spikes
This compares the first round, when both still used WorkOS and Sanity.

| | A: TanStack Start + Drizzle + D1 | B: RedwoodSDK + SQLite Durable Objects |
| --- | --- | --- |
| Event page: image, PortableText | Works | Works |
| Join/leave, user from session | Works (local test users) | Works (local test users) |
| Other visitors see changes live | No, needs a reload | Yes |
| Redirect to WorkOS with return path | Works | Works |
| Auth code | A few short route files | About 100 lines of our own |
| CPU per event page, warm | ~7 ms | ~9 ms |
| CPU, first request | ~50 ms | ~30 ms |

CPU is workerd process time on a laptop with a production build. It leaves out WorkOS session checks.
After the switch, spike A takes ~7 ms warm and ~30 ms on the first request, with real session checks included.

## What hurt
- **Workers free plan allows 10 ms CPU per request.** Both are close to it when warm and over it when cold. We may need the paid plan; only a deploy will tell.
- **Workers has no Icelandic locale data.** `toLocaleString("is-IS")` gives English on the server. Dates need our own formatter, and Luxon relies on the same data.
- A: Cloudflare's new `cf d1 migrations` command only accepts a database UUID, even locally.
- A: server function types reject PortableText unless output checking is switched off for that function.
- B: database and realtime docs are marked experimental, and the realtime variant that lets idle connections sleep is undocumented.
- B: any connected client can write synced state, so it can only be used as a "something changed" signal.

## Questions
- **WorkOS SDK?** TanStack Start has a maintained one, but we no longer need WorkOS.
- **Sanity?** Dropped. All 6 events and their images import into D1 and R2.
- **Content updates without `revalidateTag`?** Events are read from D1 on each request, so `/api/revalidate` can go.
- **Neon data?** Unknown: the saved dev credentials are rejected. All 22 members import from the WorkOS dev environment instead. Old waitlists, restaurants and votes would need working Neon credentials.
- **Tailwind and shadcn/ui?** Yes. Button, Table and AspectRatio were copied unchanged and work on Tailwind 4 and React 19.

## Proposed ticket changes
- Keep the behaviour, rewrite the instructions: #5, #7, #8
- Close, no longer needed: #1 (only its WorkOS sign-in test was left)
- Close as replaced by the rewrite: #4 (its unmerged branch included), #6, #10, #11, #12, #13

The spike code is on a local branch, `spike/16-stack`, and isn't pushed yet.

Sources: npm registry; the WorkOS AuthKit package READMEs; docs.rwsdk.com; developers.cloudflare.com (Workers limits, D1 and Durable Objects pricing, Vite plugin, `cf` CLI); the vinext README; Better Auth docs (passkey, Drizzle, TanStack Start).
