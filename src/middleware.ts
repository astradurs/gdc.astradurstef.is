import { authkitMiddleware } from "@workos-inc/authkit-nextjs"

// Keeps the AuthKit session cookie fresh and makes the session available to
// `withAuth()` (and so `getCurrentUser()`). Pages decide for themselves whether
// they need a signed-in user.
export default authkitMiddleware()

export const config = {
  matcher: [
    // match all routes except static files and APIs
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
}
