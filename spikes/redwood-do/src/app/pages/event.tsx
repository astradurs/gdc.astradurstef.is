import type { RequestInfo } from "rwsdk/worker";
import { getEntries } from "@/app/waitlist";
import { LiveWaitlist } from "@/app/live-waitlist";
import { EventInfo } from "@/components/event-info";
import { getEvent } from "@/lib/sanity";

export async function EventPage({ params, ctx }: RequestInfo<{ slug: string }>) {
  const [event, entries] = await Promise.all([
    getEvent(params.slug),
    getEntries(params.slug),
  ]);
  if (!event) return <h2>No event found</h2>;
  return (
    <main className="mx-auto grid max-w-4xl gap-4 p-8">
      <header className="flex justify-between">
        <h2 className="text-3xl font-bold">{event.title}</h2>
        <a href="/sign-out">Skrá út {ctx.user?.firstName ?? ctx.user?.email}</a>
      </header>
      <div className="grid gap-4 sm:grid-cols-2">
        <EventInfo event={event} />
        <LiveWaitlist slug={params.slug} initial={entries} />
      </div>
    </main>
  );
}
