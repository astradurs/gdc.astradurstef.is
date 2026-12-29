import { createClient } from "@sanity/client"
import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url"
import type { PortableTextBlock } from "@portabletext/react"
import { env } from "cloudflare:workers"

export type GdcEvent = {
  title: string
  slug: string
  body: PortableTextBlock[] | null
  date: string
  limit: number | null
  location: { title: string; address: string } | null
  imageUrl: string | null
  imageAlt: string
}

const eventQuery = `*[_type == "gdcevent" && slug.current == $slug][0]{
  title, "slug": slug.current, body, date, limit, location, image
}`

/** Read on every request, straight from Sanity's CDN: no cache to revalidate. */
export async function getEvent(slug: string): Promise<GdcEvent | null> {
  const config = {
    projectId: env.SANITY_PROJECT_ID,
    dataset: env.SANITY_DATASET,
  }
  const client = createClient({
    ...config,
    apiVersion: "2024-10-01",
    useCdn: true,
  })
  const doc = await client.fetch<
    | (Omit<GdcEvent, "imageUrl" | "imageAlt"> & {
        image: (SanityImageSource & { alt?: string }) | null
      })
    | null
  >(eventQuery, { slug })
  if (!doc) return null

  const { image, ...event } = doc
  return {
    ...event,
    imageUrl: image
      ? createImageUrlBuilder(config).image(image).width(800).height(400).auto("format").url()
      : null,
    imageAlt: image?.alt ?? "",
  }
}
