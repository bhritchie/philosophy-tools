import { Link } from "react-router";
import type { ToolManifest } from "~/tools/types";
import { StarButton } from "./star-button";

export function ToolCard({
  tool,
  starred,
  onToggleStar,
}: {
  tool: ToolManifest;
  starred: boolean;
  onToggleStar: () => void;
}) {
  return (
    <li className="relative" data-testid="tool-card" data-slug={tool.slug}>
      <Link
        to={`/${tool.slug}`}
        className="flex h-full flex-col gap-1 rounded-md border border-border bg-card px-4 py-3 pr-12 text-card-foreground transition-colors hover:border-primary"
      >
        <h2 className="text-[1.12rem] font-bold">
          {tool.title}
          {tool.status === "building" && (
            <span className="small-caps-title ml-2 text-[0.85rem] font-normal text-primary">Draft</span>
          )}
          {tool.status === "beta" && (
            <span className="small-caps-title ml-2 text-[0.85rem] font-normal text-primary">Beta</span>
          )}
        </h2>
        <p className="text-[0.98rem] leading-snug text-muted-foreground">{tool.summary}</p>
      </Link>
      {/* Outside the link: a button can't sit inside an <a>. */}
      <StarButton title={tool.title} starred={starred} onToggle={onToggleStar} className="absolute top-2.5 right-2" />
    </li>
  );
}
