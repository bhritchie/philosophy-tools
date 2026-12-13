import { createRequestHandler } from "react-router";
import { withSecurityHeaders } from "../app/lib/security-headers";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default {
  async fetch(request) {
    return withSecurityHeaders(await requestHandler(request));
  },
} satisfies ExportedHandler<Env>;
