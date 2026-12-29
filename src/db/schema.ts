import { integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { user } from './auth-schema'

export * from './auth-schema'

const now = () => new Date()

/**
 * With a userId: a personal link, single use, for that member.
 * Without: the shared link, where people pick their own name from the list.
 */
export const invite = sqliteTable('invite', {
  tokenHash: text().primaryKey(),
  userId: text().references(() => user.id, { onDelete: 'cascade' }),
  expiresAt: integer({ mode: 'timestamp_ms' }).notNull(),
  usedAt: integer({ mode: 'timestamp_ms' }),
})

export const event = sqliteTable('event', {
  slug: text().primaryKey(),
  title: text().notNull(),
  /** Markdown */
  body: text().notNull().default(''),
  date: integer({ mode: 'timestamp_ms' }).notNull(),
  registrationStart: integer({ mode: 'timestamp_ms' }),
  registrationEnd: integer({ mode: 'timestamp_ms' }),
  place: text().notNull().default(''),
  address: text().notNull().default(''),
  seats: integer(),
  imageKey: text(),
  published: integer({ mode: 'boolean' }).notNull().default(false),
})

export const waitlist = sqliteTable(
  'waitlist',
  {
    eventSlug: text()
      .notNull()
      .references(() => event.slug, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    createdAt: integer({ mode: 'timestamp_ms' }).notNull().$defaultFn(now),
  },
  (t) => [primaryKey({ columns: [t.eventSlug, t.userId] })],
)
