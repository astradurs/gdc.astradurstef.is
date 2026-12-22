import { parseBody } from "next-sanity/webhook"
import { revalidateTag } from "next/cache"
import { NextResponse, type NextRequest } from "next/server"

type WebhookPayload = { _type: string }

// Sanity webhook endpoint. Revalidates the cache tag matching the changed
// document's `_type` (e.g. `gdcevent`).
export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET
  if (!secret) {
    console.error("SANITY_REVALIDATE_SECRET is not set")
    return NextResponse.json({ message: "Not configured" }, { status: 500 })
  }

  try {
    const { isValidSignature, body } = await parseBody<WebhookPayload>(
      request,
      secret,
      true,
    )

    if (!isValidSignature) {
      return NextResponse.json(
        { message: "Invalid signature" },
        { status: 401 },
      )
    }

    if (!body?._type) {
      return NextResponse.json({ message: "Missing _type" }, { status: 400 })
    }

    revalidateTag(body._type)
    return NextResponse.json({ revalidated: true, tag: body._type })
  } catch (error) {
    console.error("Error handling Sanity webhook", error)
    return NextResponse.json({ message: "Bad request" }, { status: 400 })
  }
}
