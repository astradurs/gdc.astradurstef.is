import { env } from "cloudflare:workers";
import { createDb, type Database } from "rwsdk/db";
import type { migrations } from "./migrations";

export const db = createDb<Database<typeof migrations>>(env.DATABASE, "gdc");
