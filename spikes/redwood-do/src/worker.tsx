import { env } from "cloudflare:workers";
import { render, route } from "rwsdk/router";
import { SyncedStateServer, syncedStateRoutes } from "rwsdk/use-synced-state/hibernation/worker";
import { defineApp } from "rwsdk/worker";
import { Document } from "@/app/document";
import { setCommonHeaders } from "@/app/headers";
import { EventPage } from "@/app/pages/event";
import { Home } from "@/app/pages/home";
import { callback, type SessionUser, sessionMiddleware, signIn, signOut } from "@/lib/auth";

export { Database } from "@/db/durable-object";
export { SyncedStateServer };

export type AppContext = { user: SessionUser | null };

export default defineApp([
  setCommonHeaders(),
  route("/sign-in", signIn),
  route("/callback", callback),
  route("/sign-out", signOut),
  sessionMiddleware,
  // Only signed-in visitors may open the realtime socket.
  ({ request, ctx }) => {
    if (new URL(request.url).pathname.startsWith("/__synced-state") && !ctx.user) {
      return new Response("Unauthorized", { status: 401 });
    }
  },
  ...syncedStateRoutes(() => env.SYNCED_STATE_SERVER),
  render(Document, [
    route("/", Home),
    route("/events/:slug", [
      ({ ctx, request }) => {
        if (!ctx.user) {
          const { origin, pathname } = new URL(request.url);
          return Response.redirect(
            `${origin}/sign-in?returnTo=${encodeURIComponent(pathname)}`,
            302,
          );
        }
      },
      EventPage,
    ]),
  ]),
]);
