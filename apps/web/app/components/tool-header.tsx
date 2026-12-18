import { useStarred } from "~/lib/starred";
import type { ToolManifest } from "~/tools/types";
import { ConstructionNotice } from "./construction-notice";
import { StarButton } from "./star-button";

/** `notice: false` leaves out the under-construction notice, for a tool that is ready but not yet launched. */
export function ToolHeader({ tool, notice = true }: { tool: ToolManifest; notice?: boolean }) {
  const { isStarred, toggle } = useStarred();
  return (
    <header className="rise mb-8 max-w-prose">
      <div className="flex items-start gap-3">
        <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em]">
          {tool.title}
          {tool.status === "beta" && (
            <span data-testid="beta-tag" className="small-caps-title ml-3 align-middle text-base font-normal text-primary">
              Beta
            </span>
          )}
        </h1>
        <StarButton
          title={tool.title}
          starred={isStarred(tool.slug)}
          onToggle={() => toggle(tool.slug)}
          className="mt-2"
        />
      </div>
      <p className="mt-3 text-muted-foreground">{tool.description}</p>
      {notice && tool.status !== "ready" && tool.status !== "beta" && (
        <div className="mt-6">
          <ConstructionNotice title="Under construction">
            This is a draft and has not been checked for correctness.
          </ConstructionNotice>
        </div>
      )}
    </header>
  );
}
