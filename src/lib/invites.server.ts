import { and, asc, eq, gt, isNull } from 'drizzle-orm'
import { db } from '@/db'
import { invite, user } from '@/db/schema'

const DAY = 24 * 60 * 60 * 1000

async function hashToken(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('')
}

/** Returns the token. Only its hash is stored, so it can't be shown again. */
export async function createInvite(userId: string | null) {
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
  const row = {
    tokenHash: await hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + (userId ? 7 : 14) * DAY),
  }
  // A new link replaces the old one, for a member and for the shared link alike.
  await db.batch([
    db.delete(invite).where(userId ? eq(invite.userId, userId) : isNull(invite.userId)),
    db.insert(invite).values(row),
  ])
  return token
}

export async function findInvite(token: string) {
  const [row] = await db
    .select()
    .from(invite)
    .where(
      and(
        eq(invite.tokenHash, await hashToken(token)),
        isNull(invite.usedAt),
        gt(invite.expiresAt, new Date()),
      ),
    )
  return row ?? null
}

/** Admins never appear on the shared link: they get in with a personal one. */
const claimable = and(isNull(user.claimedAt), eq(user.isAdmin, false))

export function listClaimable() {
  return db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(claimable)
    .orderBy(asc(user.name))
}

export type InviteContext = { token: string; userId?: string }

/** Who this invite may create a passkey for, or null if it isn't allowed. */
export async function resolveInvitee({ token, userId }: InviteContext) {
  const found = await findInvite(token)
  if (!found) return null
  const [member] = await db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(
      found.userId
        ? eq(user.id, found.userId)
        : and(eq(user.id, userId ?? ''), claimable),
    )
  return member ?? null
}

/**
 * Uses up the invite just before the passkey is saved. Each case is a single
 * conditional UPDATE, so of two people racing for one name only one succeeds.
 */
export async function claimInvite(context: InviteContext, memberId: string) {
  const found = await findInvite(context.token)
  if (!found) return false
  const claimedAt = new Date()
  if (!found.userId) {
    const rows = await db
      .update(user)
      .set({ claimedAt })
      .where(and(eq(user.id, memberId), claimable))
      .returning({ id: user.id })
    return rows.length === 1
  }
  if (found.userId !== memberId) return false
  const rows = await db
    .update(invite)
    .set({ usedAt: claimedAt })
    .where(and(eq(invite.tokenHash, found.tokenHash), isNull(invite.usedAt)))
    .returning({ id: invite.userId })
  if (rows.length !== 1) return false
  await db.update(user).set({ claimedAt }).where(eq(user.id, memberId))
  return true
}
