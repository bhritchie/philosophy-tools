import { formatEventDate, upcomingEvents } from "@philosophy-tools/engine-event-calendar";
import { ToolHeader } from "~/components/tool-header";
import { manifest } from "./manifest";
import { sampleEvents } from "./sample-events";
import type { Route } from "./+types/route";

export function meta(_: Route.MetaArgs) {
  return [{ title: `${manifest.title} · Philosophy Tools` }, { name: "description", content: manifest.description }];
}

// Server-rendered: the loader runs in the Worker.
export function loader() {
  const today = new Date().toISOString().slice(0, 10);
  return { events: upcomingEvents(sampleEvents, today) };
}

export default function EventCalendar({ loaderData }: Route.ComponentProps) {
  const { events } = loaderData;
  return (
    <div>
      <ToolHeader tool={manifest} />
      {events.length === 0 ? (
        <p>No upcoming events.</p>
      ) : (
        <ul className="max-w-prose divide-y divide-border border-y border-border" data-testid="event-list">
          {events.map((e) => (
            <li key={e.id} className="py-4">
              <p className="font-medium">{e.title}</p>
              <p className="mt-1 font-sans text-sm text-muted-foreground">
                <time dateTime={e.date}>{formatEventDate(e.date)}</time> · {e.location}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
