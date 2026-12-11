import { data } from "react-router";

export function loader() {
  throw data(null, { status: 404 });
}

// Rendering is handled by the root ErrorBoundary.
export default function NotFound() {
  return null;
}
