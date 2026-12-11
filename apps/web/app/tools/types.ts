/**
 * A tool manifest. Plain data only: routes.ts imports manifests at build time,
 * so this file and every manifest.ts must not import React or browser code.
 */
export interface ToolManifest {
  /** URL slug; also the folder name under app/tools and packages/engines. */
  slug: string;
  title: string;
  /** One line, shown in the directory. */
  description: string;
  tier: "free" | "pro";
  /** "building" shows an under-construction notice on the card and the page. */
  status: "building" | "ready";
  /** Version of this tool's saved-item payload schema. */
  savedItemSchemaVersion: number;
}
