/**
 * A tool manifest. Plain data only: routes.ts imports manifests at build time,
 * so this file and every manifest.ts must not import React or browser code.
 */
export interface ToolManifest {
  /** URL slug; also the folder name under app/tools and packages/engines. */
  slug: string;
  title: string;
  /** One short line for the home-page card (at most 70 characters): the idea, not the features. */
  summary: string;
  /** A fuller description, shown at the top of the tool's own page. */
  description: string;
  tier: "free" | "pro";
  /**
   * "coming-soon": merged but not launched. The page works at /<slug> (for
   * testing), but the home page shows an unlinked "Coming soon" card instead.
   * "building" shows an under-construction notice on the card and the page.
   * "beta" is launched and usable but still changing: a "Beta" tag on the card
   * and beside the page title, with no under-construction notice.
   */
  status: "coming-soon" | "building" | "beta" | "ready";
  /** Version of this tool's saved-item payload schema. */
  savedItemSchemaVersion: number;
}
