import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { importEvents, importMembers } from '@/lib/import'
import {
  addMember,
  createPersonalLink,
  createSharedLink,
  loadAdmin,
  resetMember,
  revokeSharedLink,
} from '@/lib/members'

export const Route = createFileRoute('/admin/')({
  loader: () => loadAdmin(),
  component: Admin,
  errorComponent: () => <Page title="Aðeins fyrir stjórnendur">{null}</Page>,
})

function Admin() {
  const { members, events, sharedUntil } = Route.useLoaderData()
  const router = useRouter()
  const [link, setLink] = useState<{ label: string; url: string } | null>(null)
  const [status, setStatus] = useState('')

  const run = async (action: () => Promise<unknown>, done = '') => {
    setStatus('Augnablik…')
    try {
      await action()
      await router.invalidate()
      setStatus(done)
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Eitthvað fór úrskeiðis')
    }
  }
  const show = (label: string, make: () => Promise<string>) =>
    run(async () => {
      setLink({ label, url: `${window.location.origin}/invite#${await make()}` })
    })

  return (
    <Page title="Stjórn" me={{ name: '', isAdmin: true }}>
      <p role="status">{status}</p>
      {link ? (
        <section className="grid gap-2 rounded-md border p-4">
          <strong>{link.label}</strong>
          <input
            readOnly
            aria-label="Boðshlekkur"
            className="w-full rounded-md border p-2"
            value={link.url}
            onFocus={(e) => e.target.select()}
          />
          <span>Afritaðu hlekkinn núna, hann birtist ekki aftur.</span>
        </section>
      ) : null}

      <h2 className="text-xl font-bold">Hóphlekkur</h2>
      <p>
        {sharedUntil
          ? `Virkur til ${formatDate(sharedUntil)}. Allir með hlekkinn geta valið sér laust nafn.`
          : 'Enginn virkur hlekkur.'}
      </p>
      <div className="flex gap-2">
        <Button onClick={() => show('Hóphlekkur', () => createSharedLink())}>
          Búa til nýjan hóphlekk
        </Button>
        {sharedUntil ? (
          <Button variant="outline" onClick={() => run(() => revokeSharedLink())}>
            Slökkva á hlekk
          </Button>
        ) : null}
      </div>

      <h2 className="text-xl font-bold">Félagar</h2>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const form = e.currentTarget
          const name = String(new FormData(form).get('name'))
          void show(`Hlekkur fyrir ${name}`, () => addMember({ data: name })).then(() =>
            form.reset(),
          )
        }}
      >
        <input name="name" required placeholder="Nafn" className="rounded-md border p-2" />
        <Button type="submit">Bæta við</Button>
      </form>
      <Table>
        <TableBody>
          {members.map((m) => (
            <TableRow key={m.id}>
              <TableCell>
                {m.name} {m.isAdmin ? '(stjórnandi)' : ''}
              </TableCell>
              <TableCell>{m.claimedAt ? formatDate(m.claimedAt) : 'Laust'}</TableCell>
              <TableCell className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    show(`Hlekkur fyrir ${m.name}`, () => createPersonalLink({ data: m.id }))
                  }
                >
                  Eigin hlekkur
                </Button>
                {m.claimedAt && !m.isAdmin ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      if (window.confirm(`Losa ${m.name} og eyða lyklum?`)) {
                        void run(() => resetMember({ data: m.id }))
                      }
                    }}
                  >
                    Losa
                  </Button>
                ) : null}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <h2 className="text-xl font-bold">Viðburðir</h2>
      <Link to="/admin/events/$slug" params={{ slug: 'new' }} className="underline">
        Nýr viðburður
      </Link>
      <ul>
        {events.map((e) => (
          <li key={e.slug}>
            <Link to="/admin/events/$slug" params={{ slug: e.slug }} className="underline">
              {e.title}
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="text-xl font-bold">Flutningur</h2>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => run(() => importMembers(), 'Félagar sóttir')}>
          Sækja félaga úr WorkOS
        </Button>
        <Button variant="outline" onClick={() => run(() => importEvents(), 'Viðburðir sóttir')}>
          Sækja viðburði úr Sanity
        </Button>
      </div>
    </Page>
  )
}
