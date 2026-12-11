export function loader() {
  return Response.json(
    { status: "ok", version: __APP_VERSION__ },
    { headers: { "Cache-Control": "no-store" } },
  );
}
