import { Link } from "react-router";
import type { ToolManifest } from "~/tools/types";

export function ToolCard({ tool }: { tool: ToolManifest }) {
  return (
    <li>
      <Link
        to={`/tools/${tool.slug}`}
        className="block rounded-lg border border-neutral-200 p-4 hover:border-neutral-400 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-800 dark:hover:border-neutral-600"
      >
        <h3 className="font-semibold">{tool.title}</h3>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{tool.description}</p>
      </Link>
    </li>
  );
}
