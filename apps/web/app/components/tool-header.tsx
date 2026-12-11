import type { ToolManifest } from "~/tools/types";

export function ToolHeader({ tool }: { tool: ToolManifest }) {
  return (
    <header className="mb-8 max-w-prose">
      <h1 className="text-4xl font-semibold leading-tight tracking-[-0.01em]">{tool.title}</h1>
      <p className="mt-3 text-muted-foreground">{tool.description}</p>
    </header>
  );
}
