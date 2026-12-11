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
    <div className="space-y-14">
      <section className="max-w-prose">
        <p className="font-sans text-[13px] font-medium tracking-[0.08em] text-primary uppercase">
          For philosophers and their students
        </p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-[-0.01em] sm:text-5xl">Philosophy Tools</h1>
        <p className="mt-4 text-muted-foreground">
          Web tools for philosophers and philosophy students. Use any tool without an account.
        </p>
      </section>
      <section aria-labelledby="featured-heading">
        <h2 id="featured-heading" className="text-2xl font-semibold">
          Tools
        </h2>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.slice(0, 4).map((t) => (
            <ToolCard key={t.slug} tool={t} />
          ))}
        </ul>
        <p className="mt-4">
          <Link to="/tools" className="font-sans text-[15px] text-primary underline underline-offset-4">
            All tools
          </Link>
        </p>
      </section>
    </div>
  );
}
