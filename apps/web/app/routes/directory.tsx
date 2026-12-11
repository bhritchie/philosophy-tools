import { ToolCard } from "~/components/tool-card";
import { tools } from "~/tools/registry";
import type { Route } from "./+types/directory";

export function meta(_: Route.MetaArgs) {
  return [{ title: "All tools · Philosophy Tools" }];
}

export default function Directory() {
  return (
    <div>
      <h1 className="text-3xl font-semibold tracking-tight">All tools</h1>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {tools.map((t) => (
          <ToolCard key={t.slug} tool={t} />
        ))}
      </ul>
    </div>
  );
}
