import type { ComingSoonTool } from "~/tools/coming-soon";

/** A home-page card for a tool that isn't live yet: no link, no star. */
export function ComingSoonCard({ tool }: { tool: ComingSoonTool }) {
  return (
    <li data-testid="coming-soon-card" data-slug={tool.slug}>
      <div
        aria-disabled="true"
        className="flex h-full flex-col gap-1 rounded-md border border-dashed border-border px-4 py-3 text-muted-foreground"
      >
        <h2 className="text-[1.12rem] font-bold">
          {tool.title}
          <span className="small-caps-title ml-2 text-[0.85rem] font-normal">Coming soon</span>
        </h2>
        <p className="text-[0.98rem] leading-snug">{tool.summary}</p>
      </div>
    </li>
  );
}
