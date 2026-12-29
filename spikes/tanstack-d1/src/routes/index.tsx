import { Link, createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'
import { loadHome } from '@/lib/events'
import { formatDate } from '@/lib/format'

export const Route = createFileRoute('/')({
  loader: () => loadHome(),
  component: Home,
})

function Home() {
  const { me, events } = Route.useLoaderData()
  const [error, setError] = useState('')

  if (!me) {
    return (
      <Page title="GDC">
        <Button
          onClick={async () => {
            setError('')
            const result = await authClient.signIn.passkey()
            if (result.error) return setError('Innskráning tókst ekki. Prófaðu aftur.')
            window.location.assign('/')
          }}
        >
          Skrá inn með aðgangslykli
        </Button>
        {error ? <p role="alert">{error}</p> : null}
        <p>Enginn lykill eða nýtt tæki? Biddu stjórnanda um boðshlekk.</p>
      </Page>
    )
  }

  const addPasskey = async () => {
    const result = await authClient.passkey.addPasskey()
    setError(result.error ? 'Tókst ekki að bæta við lykli.' : 'Lykli bætt við.')
  }
  return (
    <Page title="Viðburðir" me={me}>
      <ul className="grid gap-2">
        {events.map((e) => (
          <li key={e.slug}>
            <Link to="/events/$slug" params={{ slug: e.slug }} className="underline">
              {e.title}
            </Link>{' '}
            {formatDate(e.date)} {e.published ? '' : '(drög)'}
          </li>
        ))}
      </ul>
      <Button variant="outline" onClick={addPasskey}>
        Bæta við öðrum aðgangslykli
      </Button>
      {error ? <p role="status">{error}</p> : null}
    </Page>
  )
}
