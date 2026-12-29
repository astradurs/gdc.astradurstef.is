import { applyD1Migrations, type D1Migration } from 'cloudflare:test'
import { env } from 'cloudflare:workers'
import { eq } from 'drizzle-orm'
import { beforeEach, expect, test } from 'vitest'
import { db } from '@/db'
import { invite, user } from '@/db/schema'
import {
  claimInvite,
  createInvite,
  findInvite,
  listClaimable,
  resolveInvitee,
} from '@/lib/invites.server'

beforeEach(async () => {
  const { TEST_MIGRATIONS } = env as unknown as { TEST_MIGRATIONS: D1Migration[] }
  await applyD1Migrations(env.DB, TEST_MIGRATIONS)
  await db.delete(user)
  await db.delete(invite)
  await db.insert(user).values([
    { id: 'anna', name: 'Anna', email: 'anna@example.test' },
    { id: 'bjarni', name: 'Bjarni', email: 'bjarni@example.test' },
    { id: 'boss', name: 'Stjóri', email: 'boss@example.test', isAdmin: true },
  ])
})

const names = async () => (await listClaimable()).map((m) => m.name)

test('the shared link lists unclaimed members, never admins', async () => {
  expect(await names()).toEqual(['Anna', 'Bjarni'])
  const token = await createInvite(null)
  expect(await claimInvite({ token, userId: 'anna' }, 'anna')).toBe(true)
  expect(await names()).toEqual(['Bjarni'])
})

test('the shared link cannot claim an admin, an unknown or a taken name', async () => {
  const token = await createInvite(null)
  expect(await resolveInvitee({ token, userId: 'boss' })).toBeNull()
  expect(await claimInvite({ token, userId: 'boss' }, 'boss')).toBe(false)
  expect(await resolveInvitee({ token, userId: 'nobody' })).toBeNull()
  expect(await resolveInvitee({ token })).toBeNull()
  await claimInvite({ token, userId: 'anna' }, 'anna')
  expect(await resolveInvitee({ token, userId: 'anna' })).toBeNull()
})

test('only one of many simultaneous claims for a name succeeds', async () => {
  const token = await createInvite(null)
  const claims = Array.from({ length: 8 }, () => claimInvite({ token, userId: 'anna' }, 'anna'))
  expect((await Promise.all(claims)).filter(Boolean)).toHaveLength(1)
})

test('a personal link works once, and only for its own member', async () => {
  const token = await createInvite('anna')
  // The member comes from the invite, whatever the browser asks for.
  expect(await resolveInvitee({ token, userId: 'bjarni' })).toMatchObject({ id: 'anna' })
  expect(await claimInvite({ token }, 'bjarni')).toBe(false)
  expect(await claimInvite({ token }, 'anna')).toBe(true)
  expect(await claimInvite({ token }, 'anna')).toBe(false)
  expect(await findInvite(token)).toBeNull()
})

test('a personal link lets a member back in after losing a device', async () => {
  await db.update(user).set({ claimedAt: new Date() }).where(eq(user.id, 'anna'))
  const token = await createInvite('anna')
  expect(await claimInvite({ token }, 'anna')).toBe(true)
})

test('expired and replaced links stop working', async () => {
  const old = await createInvite(null)
  const current = await createInvite(null)
  expect(await findInvite(old)).toBeNull()
  expect(await findInvite(current)).not.toBeNull()
  await db.update(invite).set({ expiresAt: new Date(Date.now() - 1) })
  expect(await findInvite(current)).toBeNull()
  expect(await claimInvite({ token: current, userId: 'anna' }, 'anna')).toBe(false)
})

test('only the hash of a token is stored', async () => {
  const token = await createInvite(null)
  expect(JSON.stringify(await db.select().from(invite))).not.toContain(token)
})
