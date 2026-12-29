import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'

export function Page({
  title,
  me,
  children,
}: {
  title: string
  me?: { name: string; isAdmin: boolean } | null
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto grid max-w-4xl gap-4 p-4 sm:p-8">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-3xl font-bold">{title}</h1>
        {me ? (
          <nav className="flex items-center gap-4">
            <Link to="/">Viðburðir</Link>
            {me.isAdmin ? <Link to="/admin">Stjórn</Link> : null}
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await authClient.signOut()
                window.location.assign('/')
              }}
            >
              Skrá út {me.name}
            </Button>
          </nav>
        ) : null}
      </header>
      {children}
    </main>
  )
}
