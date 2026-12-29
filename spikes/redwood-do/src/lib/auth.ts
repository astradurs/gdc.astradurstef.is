import { CookieSessionStorage, createAuthService } from "@workos/authkit-session";
import type { RouteMiddleware } from "rwsdk/router";

export type SessionUser = {
  email: string;
  firstName: string | null;
  lastName: string | null;
};

function readCookie(request: Request, name: string) {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return null;
}

class RequestStorage extends CookieSessionStorage<Request, Response> {
  async getCookie(request: Request, name: string) {
    return readCookie(request, name);
  }
}

const auth = createAuthService<Request, Response>({
  sessionStorageFactory: (config) => new RequestStorage(config),
});

type HeadersBag = Record<string, string | string[]> | undefined;

/** Each Set-Cookie has to stay its own header, never comma-joined. */
function appendHeaders(target: Headers, bag: HeadersBag) {
  for (const [name, value] of Object.entries(bag ?? {})) {
    for (const v of [value].flat()) target.append(name, v);
  }
}

function redirect(location: string, bag?: HeadersBag) {
  const headers = new Headers({ Location: location });
  appendHeaders(headers, bag);
  return new Response(null, { status: 302, headers });
}

const safePath = (path: string | null) =>
  path && /^\/(?![/\\])/.test(path) ? path : "/";

export const sessionMiddleware: RouteMiddleware = async ({ request, response, ctx }) => {
  ctx.user = null;
  // Spike only: lets the waitlist be tested locally without a WorkOS login.
  if (import.meta.env.DEV) {
    const fake = readCookie(request, "spike-user");
    if (fake) {
      ctx.user = { email: `${fake}@example.test`, firstName: fake, lastName: "Test" };
      return;
    }
  }
  const { auth: session, refreshedSessionData } = await auth.withAuth(request);
  if (refreshedSessionData) {
    const { headers } = await auth.saveSession(undefined, refreshedSessionData);
    appendHeaders(response.headers, headers);
  }
  if (session.user) {
    const { email, firstName, lastName } = session.user;
    ctx.user = { email, firstName, lastName };
  }
};

export async function signIn({ request }: { request: Request }) {
  const returnPathname = safePath(new URL(request.url).searchParams.get("returnTo"));
  const { url, headers } = await auth.createSignIn(undefined, { returnPathname });
  return redirect(url, headers);
}

export async function callback({ request }: { request: Request }) {
  const params = new URL(request.url).searchParams;
  const code = params.get("code");
  const state = params.get("state") ?? undefined;
  if (!code) return new Response("Missing code", { status: 400 });
  try {
    const result = await auth.handleCallback(request, new Response(), { code, state });
    return redirect(safePath(result.returnPathname), result.headers);
  } catch (error) {
    console.error("Sign-in failed", error);
    const cleared = state
      ? await auth.clearPendingVerifier(undefined, { state })
      : undefined;
    const headers = new Headers();
    appendHeaders(headers, cleared?.headers);
    return new Response("Sign-in failed", { status: 400, headers });
  }
}

export async function signOut({ request }: { request: Request }) {
  const { auth: session } = await auth.withAuth(request);
  if (!session.user) return redirect("/");
  const { logoutUrl, headers } = await auth.signOut(session.sessionId, {
    returnTo: new URL("/", request.url).href,
  });
  return redirect(logoutUrl, headers);
}
