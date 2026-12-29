import Markdown from 'react-markdown'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { formatDate } from '@/lib/format'

export function EventInfo({
  event,
}: {
  event: { body: string; date: Date; place: string; address: string; imageKey: string | null }
}) {
  return (
    <div className="flex flex-col gap-4">
      {event.imageKey ? (
        <AspectRatio ratio={16 / 8}>
          <img src={`/images/${event.imageKey}`} alt="" className="h-full w-full object-cover" />
        </AspectRatio>
      ) : null}
      <div className="grid gap-2 [&_a]:underline">
        <Markdown>{event.body}</Markdown>
      </div>
      <p>
        <strong>HVAR?!</strong> {[event.place, event.address].filter(Boolean).join(', ')}
      </p>
      <p>
        <strong>HVENÆR?!</strong> {formatDate(event.date)}
      </p>
    </div>
  )
}
