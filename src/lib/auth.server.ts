import { passkey } from '@better-auth/passkey'
import { getRequestHeaders } from '@tanstack/react-start/server'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError } from 'better-auth/api'
import { env } from 'cloudflare:workers'
import { db } from '@/db'
import * as schema from '@/db/schema'
import { claimInvite, type InviteContext, resolveInvitee } from './invites.server'

const badInvite = () =>
  new APIError('FORBIDDEN', { message: 'Boðið er útrunnið eða nafnið þegar frátekið.' })

function parseContext(context: string | null | undefined): InviteContext {
  try {
    const { token, userId } = JSON.parse(context ?? '')
    if (typeof token === 'string' && (userId === undefined || typeof userId === 'string')) {
      return { token, userId }
    }
  } catch {}
  throw badInvite()
}

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, { provider: 'sqlite', schema }),
  user: {
    additionalFields: {
      isAdmin: { type: 'boolean', input: false, required: true, defaultValue: false },
    },
  },
  plugins: [
    passkey({
      rpName: 'GDC',
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
      registration: {
        // Invited people have no session yet: the invite says who they are.
        requireSession: false,
        resolveUser: async ({ context }) => {
          const member = await resolveInvitee(parseContext(context))
          if (!member) throw badInvite()
          return member
        },
        afterVerification: async ({ context, user }) => {
          // No context means a signed-in member adding another passkey.
          // Without a session the plugin has already insisted on resolveUser.
          if (!context) return
          if (!(await claimInvite(parseContext(context), user.id))) throw badInvite()
        },
      },
    }),
  ],
})

export async function getUser() {
  const session = await auth.api.getSession({ headers: getRequestHeaders() })
  return session?.user ?? null
}

export async function requireUser() {
  const user = await getUser()
  if (!user) throw new Error('Not signed in')
  return user
}

export async function requireAdmin() {
  const user = await requireUser()
  if (!user.isAdmin) throw new Error('Admins only')
  return user
}
