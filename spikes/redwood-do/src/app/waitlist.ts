"use server";

import { env } from "cloudflare:workers";
import { requestInfo, serverQuery } from "rwsdk/worker";
import { db } from "@/db";
import { getEvent } from "@/lib/sanity";

export type Entry = { firstName: string | null; lastName: string | null; isMe: boolean };

function requireUser() {
  const { user } = requestInfo.ctx;
  if (!user) throw new Response("Unauthorized", { status: 401 });
  return user;
}

/**
 * Tell open pages to refetch. Clients can write synced state too, so it only
 * ever carries "something changed"; the list itself always comes from the DB.
 */
async function announce(slug: string) {
  const room = env.SYNCED_STATE_SERVER.get(env.SYNCED_STATE_SERVER.idFromName(slug));
  await room.setState(crypto.randomUUID(), "waitlist-version");
}

export const getEntries = serverQuery(async (slug: string): Promise<Entry[]> => {
  const user = requireUser();
  const rows = await db
    .selectFrom("waitlist")
    .innerJoin("users", "users.email", "waitlist.email")
    .select(["users.email", "users.firstName", "users.lastName"])
    .where("eventSlug", "=", slug)
    .orderBy("createdAt")
    .execute();
  return rows.map(({ email, firstName, lastName }) => ({
    firstName,
    lastName,
    isMe: email === user.email,
  }));
});

export const joinWaitlist = serverQuery(
  async (slug: string) => {
    const user = requireUser();
    if (!(await getEvent(slug))) throw new Response("No such event", { status: 404 });
    await db
      .insertInto("users")
      .values(user)
      .onConflict((c) =>
        c.column("email").doUpdateSet({ firstName: user.firstName, lastName: user.lastName }),
      )
      .execute();
    await db
      .insertInto("waitlist")
      .values({ eventSlug: slug, email: user.email, createdAt: new Date().toISOString() })
      .onConflict((c) => c.doNothing())
      .execute();
    await announce(slug);
  },
  { method: "POST" },
);

export const leaveWaitlist = serverQuery(
  async (slug: string) => {
    const user = requireUser();
    await db
      .deleteFrom("waitlist")
      .where("eventSlug", "=", slug)
      .where("email", "=", user.email)
      .execute();
    await announce(slug);
  },
  { method: "POST" },
);
