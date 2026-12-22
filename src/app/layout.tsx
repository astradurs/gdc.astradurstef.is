import { getCurrentUser } from "@/lib/auth"
import { AuthKitProvider } from "@workos-inc/authkit-nextjs/components"
import type { Metadata } from "next"
import Header from "./components/header/header"
import "./globals.css"
import { Providers } from "./providers"

export const metadata: Metadata = {
  title: "GDC - Matarklúbbur",
  description: "Matarklúbburinn GDC: viðburðir, skráning og veitingastaðir.",
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const isAuthenticated = (await getCurrentUser()) !== null

  return (
    <html lang="is" suppressHydrationWarning>
      <body>
        <Providers
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthKitProvider>
            <main className="h-screen w-full p-2.5">
              <div className="mx-auto min-h-full max-w-5xl">
                <Header isAuthenticated={isAuthenticated} />
                {children}
              </div>
            </main>
          </AuthKitProvider>
        </Providers>
      </body>
    </html>
  )
}
