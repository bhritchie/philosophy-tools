import type { ToolManifest } from "./types";
import { manifest as begriffsschrift } from "./begriffsschrift/manifest";
import { manifest as submissionTracker } from "./submission-tracker/manifest";
import { manifest as turingMachine } from "./turing-machine/manifest";

/**
 * Every tool on the site, in directory order. Adding a tool: create
 * app/tools/<slug>/manifest.ts and route.tsx, then add the manifest here.
 * Routes and the directory are generated from this list.
 */
export const tools: readonly ToolManifest[] = [turingMachine, begriffsschrift, submissionTracker];

export function getTool(slug: string): ToolManifest | undefined {
  return tools.find((t) => t.slug === slug);
}
