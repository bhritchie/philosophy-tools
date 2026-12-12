import { ComingSoonCard } from "~/components/coming-soon-card";
import { ConstructionNotice } from "~/components/construction-notice";
import { ToolCard } from "~/components/tool-card";
import { sortStarredFirst, useStarred } from "~/lib/starred";
import { comingSoonTools } from "~/tools/coming-soon";
import { tools } from "~/tools/registry";
import type { Route } from "./+types/home";

export function meta(_: Route.MetaArgs) {
  return [
    { title: "Philosophy Tools" },
    { name: "description", content: "Web tools for philosophers and philosophy students." },
  ];
}

export default function Home() {
  const { starred, isStarred, toggle } = useStarred();
  return (
    <div className="space-y-10">
      <section className="rise max-w-prose">
        <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em] sm:text-5xl">Philosophy Tools</h1>
        <p className="mt-4 text-[1.12rem] leading-[1.5]">
          Web tools for philosophers and philosophy students: logic, computation, and the business of the
          discipline.
        </p>
        <div className="mt-6">
          <ConstructionNotice title="Work in progress">
            The site is under construction and the first tools are still being built.
          </ConstructionNotice>
        </div>
      </section>
      <div className="ornament max-w-prose" aria-hidden="true">
        &#x2767;
      </div>
      <section aria-label="Tools" className="rise rise-delay">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sortStarredFirst(tools, starred).map((t) => (
            <ToolCard key={t.slug} tool={t} starred={isStarred(t.slug)} onToggleStar={() => toggle(t.slug)} />
          ))}
          {comingSoonTools().map((t) => (
            <ComingSoonCard key={t.slug} tool={t} />
          ))}
        </ul>
      </section>
    </div>
  );
}
