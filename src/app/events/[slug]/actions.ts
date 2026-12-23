"use server"

import { prisma } from "@/db/prisma-client"
import { getCurrentUser } from "@/lib/auth"
import type { ActionResult } from "@/lib/action-result"
import { sanityFetch } from "@/sanity/lib/fetch"
import { eventQuery } from "@/sanity/lib/queries/events"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const waitlistInput = z.object({
  isoDate: z.string().trim().min(1).max(100),
})

const NOT_SIGNED_IN = "Þú þarft að skrá þig inn"
const INVALID_INPUT = "Ógild beiðni"
const GENERIC_ERROR = "Eitthvað fór úrskeiðis, reyndu aftur"

export async function removeFromWaitlist(
  _previousState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: NOT_SIGNED_IN }

  const parsed = waitlistInput.safeParse({ isoDate: formData.get("isoDate") })
  if (!parsed.success) return { ok: false, error: INVALID_INPUT }
  const { isoDate } = parsed.data

  try {
    // Only ever the signed-in user's own entry; a missing row is not an error.
    await prisma.gdcwaitlist.deleteMany({
      where: { isodate: isoDate, email: user.email },
    })
  } catch (error) {
    console.error({ f: "removeFromWaitlist" }, error)
    return { ok: false, error: GENERIC_ERROR }
  }

  revalidatePath("/events/[slug]", "page")
  return { ok: true }
}

export async function addToWaitlist(
  _previousState: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await getCurrentUser()
  if (!user) return { ok: false, error: NOT_SIGNED_IN }

  const parsed = waitlistInput.safeParse({ isoDate: formData.get("isoDate") })
  if (!parsed.success) return { ok: false, error: INVALID_INPUT }
  const { isoDate } = parsed.data

  try {
    const event = await sanityFetch({
      query: eventQuery,
      params: { slug: isoDate },
      tags: ["gdcevent"],
    })
    if (event === null) return { ok: false, error: "Viðburður fannst ekki" }

    await prisma.gdcwaitlist.upsert({
      where: { isodate_email: { isodate: isoDate, email: user.email } },
      update: {},
      create: { isodate: isoDate, email: user.email },
    })
  } catch (error) {
    console.error({ f: "addToWaitlist" }, error)
    return { ok: false, error: GENERIC_ERROR }
  }

  revalidatePath("/events/[slug]", "page")
  return { ok: true }
}
