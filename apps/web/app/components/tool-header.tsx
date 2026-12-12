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
          className="mt-1"
        />
      </div>
      <p className="mt-3 text-muted-foreground">{tool.description}</p>
      {tool.status === "building" && (
        <div className="mt-6">
          <ConstructionNotice title="Under construction">
            This tool is still being built. What you see here is an early sketch, and it will change.
          </ConstructionNotice>
        </div>
      )}
    </header>
  );
}
