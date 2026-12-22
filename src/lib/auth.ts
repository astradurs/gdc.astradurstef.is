import "server-only"

import { prisma } from "@/db/prisma-client"
import type { user as DbUser } from "@prisma/client"
import { withAuth } from "@workos-inc/authkit-nextjs"
import { cache } from "react"

export type CurrentUser = DbUser

/**
 * The database user for the current AuthKit session, or `null` when nobody is
 * signed in (or the signed-in WorkOS user has no row in the database).
 *
 * Wrapped in React `cache()` so the session read and DB lookup run once per
 * request, however many server components call it.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const { user } = await withAuth()
  if (!user) {
    return null
  }

  return prisma.user.findUnique({ where: { email: user.email } })
})

/**
 * Path of the sign-in route that returns the user to `returnTo` after login.
 * Use it as the target of a plain `<a>` or a `redirect()`.
 */
export function signInPath(returnTo: string = "/") {
  return `/sign-in?returnTo=${encodeURIComponent(returnTo)}`
}
