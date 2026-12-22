import { prisma } from "@/db/prisma-client"
import { handleAuth } from "@workos-inc/authkit-nextjs"

export const GET = handleAuth({
  // Make sure every signed-in WorkOS user has a DB row, in case the user.created
  // webhook was missed. Existing rows are left alone: the webhook owns updates.
  onSuccess: async ({ user }) => {
    await prisma.user.upsert({
      where: { email: user.email },
      create: {
        email: user.email,
        firstname: user.firstName,
        lastname: user.lastName,
        imageurl: user.profilePictureUrl,
      },
      update: {},
    })
  },
})
