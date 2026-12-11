import { type RouteConfig, index, route } from "@react-router/dev/routes";
import { tools } from "./tools/registry";

export default [
  index("routes/home.tsx"),
  route("tools", "routes/directory.tsx"),
  ...tools.map((t) => route(`tools/${t.slug}`, `tools/${t.slug}/route.tsx`)),
  route("api/health", "routes/api.health.ts"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
