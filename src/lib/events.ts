import { createServerFn } from '@tanstack/react-start'
import { and, asc, desc, eq } from 'drizzle-orm'
import { env } from 'cloudflare:workers'
import { db } from '@/db'
import { event, user, waitlist } from '@/db/schema'
import { getUser, requireAdmin, requireUser } from './auth.server'
import { storeJpeg } from './images.server'

const text = (value: unknown, max = 200) => {
  if (typeof value !== 'string' || value.length > max) throw new Error('Invalid text')
  return value.trim()
}
const slugInput = (slug: string) => {
  if (!/^[\w-]{1,100}$/.test(slug)) throw new Error('Invalid slug')
  return slug
}

export const loadHome = createServerFn({ method: 'GET' }).handler(async () => {
  const me = await getUser()
  if (!me) return { me: null, events: [] }
  const events = await db
    .select({ slug: event.slug, title: event.title, date: event.date, published: event.published })
    .from(event)
    .where(me.isAdmin ? undefined : eq(event.published, true))
    .orderBy(desc(event.date))
  return { me: { name: me.name, isAdmin: me.isAdmin }, events }
})

export const loadEventPage = createServerFn({ method: 'GET' })
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    const me = await getUser()
    if (!me) return { me: null }
    const [[found], entries] = await Promise.all([
      db.select().from(event).where(eq(event.slug, slug)),
      db
        .select({ userId: waitlist.userId, name: user.name })
        .from(waitlist)
        .innerJoin(user, eq(user.id, waitlist.userId))
        .where(eq(waitlist.eventSlug, slug))
        .orderBy(asc(waitlist.createdAt)),
    ])
    return {
      me: { name: me.name, isAdmin: me.isAdmin },
      event: found && (found.published || me.isAdmin) ? found : null,
      entries: entries.map(({ userId, name }) => ({ name, isMe: userId === me.id })),
    }
  })

export const joinWaitlist = createServerFn({ method: 'POST' })
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    const me = await requireUser()
    const [found] = await db
      .select({ slug: event.slug })
      .from(event)
      .where(and(eq(event.slug, slug), eq(event.published, true)))
    if (!found) throw new Error('No such event')
    await db.insert(waitlist).values({ eventSlug: slug, userId: me.id }).onConflictDoNothing()
  })

export const leaveWaitlist = createServerFn({ method: 'POST' })
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    const me = await requireUser()
    await db
      .delete(waitlist)
      .where(and(eq(waitlist.eventSlug, slug), eq(waitlist.userId, me.id)))
  })

export const loadEventForm = createServerFn({ method: 'GET' })
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    await requireAdmin()
    if (slug === 'new') return null
    const [found] = await db.select().from(event).where(eq(event.slug, slug))
    if (!found) throw new Error('No such event')
    return found
  })

export const saveEvent = createServerFn({ method: 'POST' })
  .validator((form: unknown) => {
    if (!(form instanceof FormData)) throw new Error('Expected a form')
    // <input type="datetime-local"> has no zone. Iceland is always UTC.
    const date = (name: string) => {
      const value = form.get(name)
      if (!value) return null
      const parsed = new Date(`${value}Z`)
      if (Number.isNaN(parsed.getTime())) throw new Error(`Invalid ${name}`)
      return parsed
    }
    const start = date('date')
    const title = text(form.get('title'))
    if (!start || !title) throw new Error('Title and date are required')
    const seats = form.get('seats') ? Number(form.get('seats')) : null
    if (seats !== null && !(Number.isInteger(seats) && seats > 0)) throw new Error('Invalid seats')
    const image = form.get('image')
    return {
      slug: form.get('slug') ? slugInput(String(form.get('slug'))) : null,
      image: image instanceof File && image.size > 0 ? image : null,
      values: {
        title,
        date: start,
        body: text(form.get('body'), 20_000),
        registrationStart: date('registrationStart'),
        registrationEnd: date('registrationEnd'),
        place: text(form.get('place')),
        address: text(form.get('address')),
        seats,
        published: form.get('published') === 'on',
      },
    }
  })
  .handler(async ({ data }) => {
    await requireAdmin()
    const slug = data.slug ?? data.values.date.toISOString().slice(0, 10)
    const [existing] = await db.select().from(event).where(eq(event.slug, slug))
    if (data.slug && !existing) throw new Error('No such event')
    if (!data.slug && existing) throw new Error('Það er þegar viðburður þennan dag.')

    const imageKey = data.image ? await storeJpeg(await data.image.arrayBuffer()) : undefined
    const values = imageKey ? { ...data.values, imageKey } : data.values
    if (existing) await db.update(event).set(values).where(eq(event.slug, slug))
    else await db.insert(event).values({ slug, ...values })
    if (imageKey && existing?.imageKey) await env.IMAGES.delete(existing.imageKey)
    return slug
  })

export const deleteEvent = createServerFn({ method: 'POST' })
  .validator(slugInput)
  .handler(async ({ data: slug }) => {
    await requireAdmin()
    const [gone] = await db.delete(event).where(eq(event.slug, slug)).returning()
    if (gone?.imageKey) await env.IMAGES.delete(gone.imageKey)
  })
