import type { ReactNode } from "react";

/** A plain reading page (About, Privacy): a title, an optional lead, then sections. */
export function TextPage({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) {
  return (
    <article className="rise max-w-prose">
      <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em]">{title}</h1>
      {lead && <p className="mt-4 text-[1.12rem] leading-[1.5]">{lead}</p>}
      <div className="mt-2 space-y-4 leading-[1.6]">{children}</div>
    </article>
  );
}

/** A section heading in the site's small-caps style. */
export function SectionTitle({ id, children }: { id: string; children: ReactNode }) {
  return (
    <h2 id={id} className="small-caps-title pt-6 text-2xl text-primary">
      {children}
    </h2>
  );
}
