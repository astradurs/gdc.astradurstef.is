import { type Migrations } from "rwsdk/db";

export const migrations = {
  "001_waitlist": {
    async up(db) {
      return [
        await db.schema
          .createTable("users")
          .addColumn("email", "text", (c) => c.primaryKey())
          .addColumn("firstName", "text")
          .addColumn("lastName", "text")
          .execute(),
        await db.schema
          .createTable("waitlist")
          .addColumn("eventSlug", "text", (c) => c.notNull())
          .addColumn("email", "text", (c) => c.notNull().references("users.email"))
          .addColumn("createdAt", "text", (c) => c.notNull())
          .addPrimaryKeyConstraint("waitlist_pk", ["eventSlug", "email"])
          .execute(),
      ];
    },
    async down(db) {
      await db.schema.dropTable("waitlist").ifExists().execute();
      await db.schema.dropTable("users").ifExists().execute();
    },
  },
} satisfies Migrations;
