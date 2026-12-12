import { redirect } from "react-router";
import type { Route } from "./+types/goedel";

/** /goedel is the other common spelling of the Gödel numbering tool’s URL. */
export function loader({ request }: Route.LoaderArgs) {
  const { search } = new URL(request.url);
  return redirect(`/godel${search}`, 301);
}
