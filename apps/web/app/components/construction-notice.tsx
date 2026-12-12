import type { ReactNode } from "react";

/** A bordered notice in the accent colour, for work-in-progress messages. */
export function ConstructionNotice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <aside
      aria-label={title}
      data-testid="construction-notice"
      className="rounded-md border-l-4 border-primary bg-muted px-5 py-3"
    >
      <p className="small-caps-title text-lg text-primary">{title}</p>
      {children && <div className="mt-1 text-[1.02rem]">{children}</div>}
    </aside>
  );
}
