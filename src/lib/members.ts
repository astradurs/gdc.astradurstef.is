import { createServerFn } from '@tanstack/react-start'
import { and, asc, eq, gt, isNull } from 'drizzle-orm'
import { db } from '@/db'
import { event, invite, passkey, session, user } from '@/db/schema'
import { requireAdmin } from './auth.server'
import { createInvite, findInvite, listClaimable } from './invites.server'

const string = (value: string) => {
  if (typeof value !== 'string' || !value.trim() || value.length > 200) {
    throw new Error('Invalid input')
  }
  return value.trim()
}

/** What an invite link opens to: a name list, one known member, or nothing. */
export const openInvite = createServerFn({ method: 'POST' })
  .validator(string)
  .handler(async ({ data: token }) => {
    const found = await findInvite(token)
    if (!found) return null
    if (!found.userId) return { shared: true, members: await listClaimable() }
    const members = await db
      .select({ id: user.id, name: user.name })
      .from(user)
      .where(eq(user.id, found.userId))
    return { shared: false, members }
  })

export const loadAdmin = createServerFn({ method: 'GET' }).handler(async () => {
  await requireAdmin()
  const [members, events, [shared]] = await Promise.all([
    db
      .select({ id: user.id, name: user.name, isAdmin: user.isAdmin, claimedAt: user.claimedAt })
      .from(user)
      .orderBy(asc(user.name)),
    db.select({ slug: event.slug, title: event.title }).from(event).orderBy(asc(event.date)),
    db
      .select({ expiresAt: invite.expiresAt })
      .from(invite)
      .where(and(isNull(invite.userId), gt(invite.expiresAt, new Date()))),
  ])
  return { members, events, sharedUntil: shared?.expiresAt ?? null }
})

export const createSharedLink = createServerFn({ method: 'POST' }).handler(async () => {
  await requireAdmin()
  return createInvite(null)
})

export const revokeSharedLink = createServerFn({ method: 'POST' }).handler(async () => {
  await requireAdmin()
  await db.delete(invite).where(isNull(invite.userId))
})

export const createPersonalLink = createServerFn({ method: 'POST' })
  .validator(string)
  .handler(async ({ data: userId }) => {
    await requireAdmin()
    return createInvite(userId)
  })

export const addMember = createServerFn({ method: 'POST' })
  .validator(string)
  .handler(async ({ data: name }) => {
    await requireAdmin()
    const id = crypto.randomUUID()
    // Better Auth requires an email. We never send any, so this is a filler.
    await db.insert(user).values({ id, name, email: `${id}@member.invalid` })
    return createInvite(id)
  })

/** Undo a wrong claim: signs them out, drops their passkeys, frees the name. */
export const resetMember = createServerFn({ method: 'POST' })
  .validator(string)
  .handler(async ({ data: userId }) => {
    await requireAdmin()
    const [member] = await db.select().from(user).where(eq(user.id, userId))
    if (!member || member.isAdmin) throw new Error('Cannot reset this member')
    await db.batch([
      db.delete(passkey).where(eq(passkey.userId, userId)),
      db.delete(session).where(eq(session.userId, userId)),
      db.delete(invite).where(eq(invite.userId, userId)),
      db.update(user).set({ claimedAt: null }).where(eq(user.id, userId)),
    ])
  })
