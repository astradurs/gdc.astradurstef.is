import { prisma } from "@/db/prisma-client"
import { WorkOS } from "@workos-inc/node"
import { NextRequest, NextResponse } from "next/server"
import DateTimeUtils from "../shared/date-time-utils"

const workos = new WorkOS(process.env.WORKOS_API_KEY)

export async function POST(request: NextRequest) {
  const secret = process.env.WORKOS_WEBHOOK_SECRET
  if (!secret) {
    console.error("WORKOS_WEBHOOK_SECRET is not set")
    return NextResponse.json(
      { success: false, error: "Webhook not configured" },
      { status: 500 },
    )
  }

  const sigHeader = request.headers.get("workos-signature")
  if (!sigHeader) {
    return NextResponse.json(
      { success: false, error: "Invalid signature" },
      { status: 401 },
    )
  }

  let payload: unknown
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid body" },
      { status: 400 },
    )
  }

  let webhookEvent
  try {
    webhookEvent = await workos.webhooks.constructEvent({
      payload,
      sigHeader,
      secret,
    })
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid signature" },
      { status: 401 },
    )
  }

  if (
    webhookEvent.event !== "user.created" &&
    webhookEvent.event !== "user.updated"
  ) {
    return NextResponse.json(
      { success: false, error: "Invalid event" },
      { status: 400 },
    )
  }

  const { email, firstName, lastName, profilePictureUrl } = webhookEvent.data
  const mockServerTime = request.nextUrl.searchParams.get("mock_server_time")
  const nowISO = new DateTimeUtils(mockServerTime ?? null).local().toISO()

  try {
    await prisma.user.upsert({
      where: { email },
      create: {
        email,
        firstname: firstName ?? null,
        lastname: lastName ?? null,
        imageurl: profilePictureUrl ?? null,
        createtime: nowISO,
        updatetime: nowISO,
      },
      update: {
        firstname: firstName ?? null,
        lastname: lastName ?? null,
        imageurl: profilePictureUrl ?? null,
        updatetime: nowISO,
      },
    })
    return NextResponse.json({ success: true }, { status: 200 })
  } catch (error) {
    console.error("user webhook: upsert failed", error)
    return NextResponse.json(
      { success: false, error: "Database error" },
      { status: 500 },
    )
  }
}
