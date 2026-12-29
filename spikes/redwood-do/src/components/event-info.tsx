import { AspectRatio } from "@/components/ui/aspect-ratio"
import type { GdcEvent } from "@/lib/sanity"
import { PortableText } from "@portabletext/react"

const MONTHS =
  "janúar febrúar mars apríl maí júní júlí ágúst september október nóvember desember".split(" ")

/**
 * The Workers runtime has no Icelandic locale data, so `toLocaleString("is-IS")`
 * gives English on the server and Icelandic in the browser. Iceland is always UTC.
 */
function formatDate(iso: string) {
  const d = new Date(iso)
  const time = d.toISOString().slice(11, 16)
  return `${d.getUTCDate()}. ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} kl. ${time}`
}

export function EventInfo({ event }: { event: GdcEvent }) {
  const date = formatDate(event.date)
  return (
    <div className="flex flex-col gap-4">
      {event.imageUrl ? (
        <AspectRatio ratio={16 / 8}>
          <img
            src={event.imageUrl}
            alt={event.imageAlt}
            className="h-full w-full object-cover"
          />
        </AspectRatio>
      ) : null}
      <div className="grid gap-2">
        {event.body ? <PortableText value={event.body} /> : null}
      </div>
      <p>
        <strong>HVAR?!</strong> {event.location?.title}, {event.location?.address}
      </p>
      <p>
        <strong>HVENÆR?!</strong> {date}
      </p>
    </div>
  )
}
