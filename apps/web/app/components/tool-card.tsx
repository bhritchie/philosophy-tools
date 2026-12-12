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
        className="flex h-full flex-col gap-2 rounded-md border border-border bg-card p-5 pr-14 text-card-foreground transition-colors hover:border-primary"
      >
        <h2 className="text-[1.2rem] font-bold">{tool.title}</h2>
        <p className="text-base leading-normal text-muted-foreground">{tool.description}</p>
        {tool.status === "building" && (
          <p className="small-caps-title mt-auto pt-2 text-[0.95rem] text-primary">Under construction</p>
        )}
      </Link>
      {/* Outside the link: a button can't sit inside an <a>. */}
      <StarButton title={tool.title} starred={starred} onToggle={onToggleStar} className="absolute top-5 right-3" />
    </li>
  );
}
