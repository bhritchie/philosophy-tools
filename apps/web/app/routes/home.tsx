import { Link } from "react-router";
import { ToolCard } from "~/components/tool-card";
import { tools } from "~/tools/registry";
import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [
    { title: "Philosophy Tools" },
    { name: "description", content: "Web tools for philosophers and philosophy students." },
  ];
}

export default function Home() {
  return (
    <div className="space-y-10">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight">Philosophy Tools</h1>
        <p className="mt-3 max-w-prose text-neutral-600 dark:text-neutral-400">
          Web tools for philosophers and philosophy students. Use any tool without an account.
        </p>
      </section>
      <section aria-labelledby="featured-heading">
        <h2 id="featured-heading" className="text-xl font-semibold">
          Tools
        </h2>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {tools.slice(0, 4).map((t) => (
            <ToolCard key={t.slug} tool={t} />
          ))}
        </ul>
        <p className="mt-4">
          <Link to="/tools" className="underline underline-offset-4">
            All tools
          </Link>
        </p>
      </section>
    </div>
  );
}
