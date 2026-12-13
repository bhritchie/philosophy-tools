import { type RouteConfig, index, route } from "@react-router/dev/routes";
import { tools } from "./tools/registry";

export default [
  index("routes/home.tsx"),
  ...tools.map((t) => route(t.slug, `tools/${t.slug}/route.tsx`)),
  route("feedback", "routes/feedback.tsx"),
  route("api/health", "routes/api.health.ts"),
  route("api/sentry-check", "routes/api.sentry-check.ts"),
  // Old /tools and /tools/<slug> URLs redirect to the new ones.
  route("tools/*", "routes/legacy-tools.ts", { id: "legacy-tools-splat" }),
  route("tools", "routes/legacy-tools.ts", { id: "legacy-tools-index" }),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
