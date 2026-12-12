import type { ToolManifest } from "~/tools/types";
import { ConstructionNotice } from "./construction-notice";

export function ToolHeader({ tool }: { tool: ToolManifest }) {
  return (
    <header className="rise mb-8 max-w-prose">
      <h1 className="text-4xl leading-tight font-bold tracking-[-0.01em]">{tool.title}</h1>
      <p className="mt-3 text-muted-foreground">{tool.description}</p>
      {tool.status === "building" && (
        <div className="mt-6">
          <ConstructionNotice title="Under construction" />
        </div>
      )}
    </header>
  );
}
