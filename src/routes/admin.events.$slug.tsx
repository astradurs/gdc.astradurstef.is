import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { Page } from '@/components/page'
import { Button } from '@/components/ui/button'
import { deleteEvent, loadEventForm, saveEvent } from '@/lib/events'

export const Route = createFileRoute('/admin/events/$slug')({
  loader: ({ params }) => loadEventForm({ data: params.slug }),
  component: EventForm,
  errorComponent: () => <Page title="Ekki í boði">{null}</Page>,
})

const field = 'w-full rounded-md border p-2'
const local = (date: Date | null | undefined) => date?.toISOString().slice(0, 16) ?? ''

/** Shrink in the browser, so the Worker never has to touch pixels. */
async function toJpeg(file: File) {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const context = canvas.getContext('2d')!
  context.fillStyle = '#fff' // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.85))
  if (!blob) throw new Error('Gat ekki lesið myndina')
  return new File([blob], 'image.jpg', { type: 'image/jpeg' })
}

function EventForm() {
  const event = Route.useLoaderData()
  const router = useRouter()
  const [status, setStatus] = useState('')

  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setStatus('Vista…')
    try {
      const image = form.get('image')
      if (image instanceof File && image.size > 0) form.set('image', await toJpeg(image))
      const slug = await saveEvent({ data: form })
      await router.invalidate()
      await router.navigate({ to: '/events/$slug', params: { slug } })
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Tókst ekki að vista')
    }
  }

  return (
    <Page title={event ? 'Breyta viðburði' : 'Nýr viðburður'} me={{ name: '', isAdmin: true }}>
      <form className="grid gap-4" onSubmit={submit}>
        {event ? <input type="hidden" name="slug" value={event.slug} /> : null}
        <label>
          Titill
          <input name="title" required defaultValue={event?.title} className={field} />
        </label>
        <label>
          Lýsing (Markdown)
          <textarea name="body" rows={8} defaultValue={event?.body} className={field} />
        </label>
        <label>
          Mynd
          <input name="image" type="file" accept="image/*" className={field} />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label>
            Hvenær
            <input name="date" type="datetime-local" required defaultValue={local(event?.date)} className={field} />
          </label>
          <label>
            Skráning opnar
            <input name="registrationStart" type="datetime-local" defaultValue={local(event?.registrationStart)} className={field} />
          </label>
          <label>
            Skráningu lýkur
            <input name="registrationEnd" type="datetime-local" defaultValue={local(event?.registrationEnd)} className={field} />
          </label>
          <label>
            Staður
            <input name="place" defaultValue={event?.place} className={field} />
          </label>
          <label>
            Heimilisfang
            <input name="address" defaultValue={event?.address} className={field} />
          </label>
          <label>
            Sæti
            <input name="seats" type="number" min={1} defaultValue={event?.seats ?? ''} className={field} />
          </label>
        </div>
        <label>
          <input name="published" type="checkbox" defaultChecked={event?.published} /> Birta
        </label>
        <Button type="submit">Vista</Button>
        {event ? (
          <Button
            variant="destructive"
            onClick={async (e) => {
              e.preventDefault()
              if (!window.confirm(`Eyða ${event.title}?`)) return
              await deleteEvent({ data: event.slug })
              await router.navigate({ to: '/admin' })
            }}
          >
            Eyða
          </Button>
        ) : null}
        <p role="status">{status}</p>
      </form>
    </Page>
  )
}
