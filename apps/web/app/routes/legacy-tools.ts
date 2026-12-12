import { redirect } from "react-router";
import type { Route } from "./+types/legacy-tools";

/**
 * Tools used to live under /tools/<slug>, and /tools was a directory page.
 * Permanently redirect those URLs to /<slug> and /, keeping the query string.
 * Browsers carry the #fragment (share links) across the redirect.
 */
export function loader({ request, params }: Route.LoaderArgs) {
  const { search } = new URL(request.url);
  const rest = params["*"] ?? "";
  return redirect(`/${rest}${search}`, 301);
}
