import { ToolCard } from "~/components/tool-card";
import { tools } from "~/tools/registry";
import type { Route } from "./+types/directory";

export function meta(_: Route.MetaArgs) {
  return [{ title: "All tools · Philosophy Tools" }];
}

export default function Directory() {
  return (
    <div>
      <h1 className="text-4xl font-semibold leading-tight tracking-[-0.01em]">All tools</h1>
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((t) => (
          <ToolCard key={t.slug} tool={t} />
        ))}
      </ul>
    </div>
  );
}
