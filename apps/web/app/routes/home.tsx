import { Link } from "react-router";
import { ConstructionNotice } from "~/components/construction-notice";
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
      <section className="rise max-w-prose">
        <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em] sm:text-5xl">Philosophy Tools</h1>
        <p className="mt-4 text-[1.12rem] leading-[1.5]">
          Web tools for philosophers and philosophy students: logic, computation, and the business of the
          discipline. Every tool will work without an account.
        </p>
        <div className="mt-6">
          <ConstructionNotice title="Work in progress">
            The site is under construction and the first tools are still being built. Check back soon.
          </ConstructionNotice>
        </div>
      </section>
      <div className="ornament max-w-prose" aria-hidden="true">
        &#x2767;
      </div>
      <section aria-labelledby="tools-heading" className="rise rise-delay">
        <h2 id="tools-heading" className="small-caps-title text-2xl text-primary">
          Coming first
        </h2>
        <ul className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {tools.slice(0, 3).map((t) => (
            <ToolCard key={t.slug} tool={t} />
          ))}
        </ul>
        <p className="mt-5 font-sans">
          <Link to="/tools" className="prose-link">
            All tools
          </Link>
        </p>
      </section>
    </div>
  );
}
