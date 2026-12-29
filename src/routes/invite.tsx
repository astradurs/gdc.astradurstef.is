import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'
import { openInvite } from '@/lib/members'

export const Route = createFileRoute('/invite')({
  head: () => ({ meta: [{ name: 'robots', content: 'noindex' }] }),
  component: Invite,
})

type Opened = Awaited<ReturnType<typeof openInvite>>
type Member = { id: string; name: string }

function Invite() {
  // The token sits after the "#", so it never reaches server logs or link previews.
  const [token, setToken] = useState('')
  const [opened, setOpened] = useState<Opened | 'loading'>('loading')
  const [chosen, setChosen] = useState<Member | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const value = window.location.hash.slice(1)
    setToken(value)
    if (!value) return setOpened(null)
    openInvite({ data: value }).then(setOpened, () => setOpened(null))
  }, [])

  if (opened === 'loading') return <Page title="GDC">Augnablik…</Page>
  if (!opened) {
    return (
      <Page title="GDC">
        <p>Þessi hlekkur virkar ekki lengur. Biddu um nýjan.</p>
      </Page>
    )
  }

  const member = opened.shared ? chosen : opened.members[0]
  if (!member) {
    return (
      <Page title="Hver ert þú?">
        <ul className="grid gap-2 sm:grid-cols-2">
          {opened.members.map((m) => (
            <li key={m.id}>
              <Button variant="outline" className="w-full" onClick={() => setChosen(m)}>
                {m.name}
              </Button>
            </li>
          ))}
        </ul>
        <p>Ekki á listanum? Biddu stjórnanda um þinn eigin hlekk.</p>
      </Page>
    )
  }

  const create = async () => {
    setError('')
    const result = await authClient.passkey.addPasskey({
      name: member.name,
      context: JSON.stringify({ token, userId: member.id }),
      createSession: true,
    })
    if (result.error) {
      return setError(result.error.message ?? 'Tókst ekki að búa til lykil. Prófaðu aftur.')
    }
    window.location.assign('/')
  }
  return (
    <Page title={`Hæ, ${member.name}!`}>
      <p>Búðu til aðgangslykil með andliti, fingrafari eða lykilorðaforriti.</p>
      <Button onClick={create}>Búa til aðgangslykil</Button>
      {opened.shared ? (
        <Button
          variant="outline"
          onClick={() => {
            setChosen(null)
            setError('')
          }}
        >
          Þetta er ekki ég
        </Button>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
    </Page>
  )
}
