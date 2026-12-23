"use server"

import { prisma } from "@/db/prisma-client"
import type { ActionResult } from "@/lib/action-result"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const voteInput = z.object({
  restaurantid: z.string().trim().min(1).max(200),
  vote: z.enum(["up", "down"]),
})

export async function upsertVote(
  _previousState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: "Þú þarft að skrá þig inn" }

  const parsed = voteInput.safeParse({
    restaurantid: formData.get("restaurantid"),
    vote: formData.get("vote"),
  })
  if (!parsed.success) return { ok: false, error: "Ógild beiðni" }
  const { restaurantid, vote } = parsed.data
  const voteValue = vote === "up"

  try {
    const restaurant = await prisma.restaurants.findUnique({
      where: { id: restaurantid },
      select: { id: true },
    })
    if (!restaurant) return { ok: false, error: "Veitingastaður fannst ekki" }

    await prisma.votes.upsert({
      where: { email_restaurantid: { email: user.email, restaurantid } },
      update: { vote: voteValue },
      create: { email: user.email, restaurantid, vote: voteValue },
    })
  } catch (error) {
    console.error({ f: "upsertVote" }, error)
    return { ok: false, error: "Eitthvað fór úrskeiðis, reyndu aftur" }
  }

  revalidatePath("/restaurants")
  return { ok: true }
}
