import { Link } from "react-router";
import type { ToolManifest } from "~/tools/types";

export function ToolCard({ tool }: { tool: ToolManifest }) {
  return (
    <li>
      <Link
        to={`/tools/${tool.slug}`}
        className="flex h-full flex-col gap-2 rounded-md border border-border bg-card p-5 text-card-foreground transition-colors hover:border-primary"
      >
        <h3 className="text-[1.15rem] font-semibold">{tool.title}</h3>
        <p className="text-base leading-normal text-muted-foreground">{tool.description}</p>
      </Link>
    </li>
  );
}
