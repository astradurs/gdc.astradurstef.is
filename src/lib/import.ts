import { createServerFn } from '@tanstack/react-start'
import { env } from 'cloudflare:workers'
import { db } from '@/db'
import { event, user } from '@/db/schema'
import { requireAdmin } from './auth.server'
import { storeJpeg } from './images.server'

// One-off moves off WorkOS and Sanity. Safe to re-run; delete after the cutover.

type WorkosPage = {
  data: { email: string; first_name: string | null; last_name: string | null }[]
  list_metadata: { after: string | null }
}

export const importMembers = createServerFn({ method: 'POST' }).handler(async () => {
  await requireAdmin()
  let added = 0
  let after: string | null = null
  do {
    const response = await fetch(
      `https://api.workos.com/user_management/users?limit=100${after ? `&after=${after}` : ''}`,
      { headers: { Authorization: `Bearer ${env.WORKOS_API_KEY}` } },
    )
    if (!response.ok) throw new Error(`WorkOS answered ${response.status}`)
    const page = (await response.json()) as WorkosPage
    for (const { email, first_name, last_name } of page.data) {
      const rows = await db
        .insert(user)
        .values({
          id: crypto.randomUUID(),
          email: email.toLowerCase(),
          name: [first_name, last_name].filter(Boolean).join(' ') || email.split('@')[0],
        })
        .onConflictDoNothing()
        .returning({ id: user.id })
      added += rows.length
    }
    after = page.list_metadata.after
  } while (after)
  return added
})

type Span = { text?: string; marks?: string[] }
type Block = {
  _type: string
  style?: string
  listItem?: string
  children?: Span[]
  markDefs?: { _key: string; href?: string }[]
}

function toMarkdown(blocks: Block[] | null) {
  return (blocks ?? [])
    .filter((block) => block._type === 'block')
    .map(({ style, listItem, children = [], markDefs = [] }) => {
      const line = children
        .map(({ text = '', marks = [] }) => {
          // Markers must hug the words: "**bold **" isn't bold in Markdown.
          const [, before, inner, afterText] = text.match(/^(\s*)([\s\S]*?)(\s*)$/)!
          if (!inner) return text
          let out = inner
          for (const mark of marks) {
            const href = markDefs.find((d) => d._key === mark)?.href
            if (mark === 'strong') out = `**${out}**`
            else if (mark === 'em') out = `*${out}*`
            else if (href) out = `[${out}](${href})`
          }
          return before + out + afterText
        })
        .join('')
        .replace(/\n/g, '  \n') // keep single line breaks
      const heading = style?.match(/^h([1-6])$/)
      if (heading) return `${'#'.repeat(Number(heading[1]))} ${line}`
      if (listItem) return `${listItem === 'number' ? '1.' : '-'} ${line}`
      return style === 'blockquote' ? `> ${line}` : line
    })
    .join('\n\n')
}

type SanityEvent = {
  title: string
  slug: string
  body: Block[] | null
  date: string
  registration_start: string | null
  registration_end: string | null
  location: { title?: string; address?: string } | null
  limit: number | null
  imageUrl: string | null
}

export const importEvents = createServerFn({ method: 'POST' }).handler(async () => {
  await requireAdmin()
  const query = `*[_type == "gdcevent" && defined(slug.current) && defined(date)]{
    title, "slug": slug.current, body, date, registration_start, registration_end,
    location, limit, "imageUrl": image.asset->url
  }`
  const response = await fetch(
    `https://${env.SANITY_PROJECT_ID}.api.sanity.io/v2024-10-01/data/query/${env.SANITY_DATASET}?query=${encodeURIComponent(query)}`,
  )
  if (!response.ok) throw new Error(`Sanity answered ${response.status}`)
  const { result } = (await response.json()) as { result: SanityEvent[] }
  const have = new Set((await db.select({ slug: event.slug }).from(event)).map((e) => e.slug))
  const missing = result.filter((e) => !have.has(e.slug))
  for (const e of missing) {
    let imageKey: string | null = null
    if (e.imageUrl) {
      const image = await fetch(`${e.imageUrl}?w=1600&fit=max&fm=jpg&q=85`)
      if (!image.ok) throw new Error(`Image for ${e.slug} answered ${image.status}`)
      imageKey = await storeJpeg(await image.arrayBuffer())
    }
    const date = (value: string | null) => (value ? new Date(value) : null)
    await db.insert(event).values({
      slug: e.slug,
      title: e.title,
      body: toMarkdown(e.body),
      date: new Date(e.date),
      registrationStart: date(e.registration_start),
      registrationEnd: date(e.registration_end),
      place: e.location?.title ?? '',
      address: e.location?.address ?? '',
      seats: e.limit,
      imageKey,
      published: true,
    })
  }
  return missing.length
})
