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
        <ul className="divide-y divide-neutral-200 dark:divide-neutral-800" data-testid="event-list">
          {events.map((e) => (
            <li key={e.id} className="py-3">
              <p className="font-medium">{e.title}</p>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                <time dateTime={e.date}>{formatEventDate(e.date)}</time> · {e.location}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
