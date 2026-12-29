import { Link, createFileRoute, notFound, redirect, useRouter } from '@tanstack/react-router'
import { Loader2Icon, Trash2Icon } from 'lucide-react'
import { useTransition } from 'react'
import { EventInfo } from '@/components/event-info'
import { Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table'
import { joinWaitlist, leaveWaitlist, loadEventPage } from '@/lib/events'

export const Route = createFileRoute('/events/$slug')({
  loader: async ({ params }) => {
    const page = await loadEventPage({ data: params.slug })
    if (!page.me) throw redirect({ to: '/' })
    if (!page.event) throw notFound()
    return { me: page.me, event: page.event, entries: page.entries }
  },
  component: EventPage,
  notFoundComponent: () => <Page title="Enginn viðburður fannst">{null}</Page>,
})

function EventPage() {
  const { me, event, entries } = Route.useLoaderData()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const run = (action: typeof joinWaitlist) =>
    startTransition(async () => {
      await action({ data: event.slug })
      await router.invalidate()
    })

  return (
    <Page title={event.title} me={me}>
      {me.isAdmin ? (
        <Link to="/admin/events/$slug" params={{ slug: event.slug }} className="underline">
          Breyta viðburði
        </Link>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <EventInfo event={event} />
        <div>
          <Button
            className="w-full"
            disabled={pending || entries.some((e) => e.isMe)}
            onClick={() => run(joinWaitlist)}
          >
            {pending ? <Loader2Icon className="animate-spin" /> : 'Skrá mig'}
          </Button>
          <Table>
            <TableBody>
              {entries.map((entry, i) => (
                <TableRow key={i}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{entry.name}</TableCell>
                  <TableCell>
                    {entry.isMe ? (
                      <Button
                        variant="destructive"
                        size="icon"
                        aria-label="Afskrá mig"
                        disabled={pending}
                        onClick={() => run(leaveWaitlist)}
                      >
                        <Trash2Icon />
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </Page>
  )
}
