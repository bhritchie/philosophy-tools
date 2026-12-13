import { Link } from "react-router";

import { useStarred } from "~/lib/starred";
import type { ToolManifest } from "~/tools/types";
import { ConstructionNotice } from "./construction-notice";
import { StarButton } from "./star-button";

export function ToolHeader({ tool }: { tool: ToolManifest }) {
  const { isStarred, toggle } = useStarred();
  return (
    <header className="rise mb-8 max-w-prose">
      <div className="flex items-start gap-3">
        <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em]">{tool.title}</h1>
        <StarButton
          title={tool.title}
          starred={isStarred(tool.slug)}
          onToggle={() => toggle(tool.slug)}
          className="mt-2"
        />
      </div>
      <p className="mt-3 text-muted-foreground">{tool.description}</p>
      <p className="mt-2 font-sans text-sm">
        <Link to={`/feedback?tool=${tool.slug}`} className="prose-link">
          Send feedback on this tool
        </Link>
      </p>
      {tool.status !== "ready" && (
        <div className="mt-6">
          <ConstructionNotice title="Under construction">
            This is a draft and has not been checked for correctness.
          </ConstructionNotice>
        </div>
      )}
    </header>
  );
}
