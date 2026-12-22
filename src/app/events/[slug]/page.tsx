import { getCurrentUser, signInPath } from "@/lib/auth"
import { redirect } from "next/navigation"
import EventInfo from "./components/event-info"
import Waitlist from "./components/waitlist"

export default async function Event({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const p = await params

  const user = await getCurrentUser()
  if (user === null) {
    return redirect(signInPath(`/events/${p.slug}`))
  }

  const event = await fetch(`${process.env.HOST}/api/events/${p.slug}`, {
    method: "GET",
    cache: "no-store",
  }).then((res) => res.json())

  if (event.error !== undefined) {
    return <h2>No event found </h2>
  }

  return (
    <div className="grid gap-4">
      <h2 className="text-center">{event.title}</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <EventInfo event={event} />
        <Waitlist
          email={user.email}
          isoDate={p.slug}
          registrationStatus={event.registrationStatus}
          registrationStart={event.registration_start}
          waitlist={event.waitlist}
        />
      </div>
    </div>
  )
}
