import { expect, test, type Request } from "@playwright/test";

// Sentry only reports from deployed builds (previews and production), so this
// runs only against E2E_BASE_URL. Envelopes are intercepted and never sent.
test.skip(!process.env.E2E_BASE_URL, "Sentry is off in local builds");

const PROJECT_ID = "4512583783677952";

test("browser errors reach Sentry with no share fragment or query", async ({ page }) => {
  const bodies: string[] = [];
  const isEnvelope = (req: Request) => req.url().includes(`/api/${PROJECT_ID}/envelope/`);
  page.on("request", (req) => {
    if (isEnvelope(req)) bodies.push(req.postData() ?? "");
  });
  await page.route(`**/api/${PROJECT_ID}/envelope/**`, (route) => route.fulfill({ status: 200, body: "{}" }));
  const sent = page.waitForRequest(
    (req) => isEnvelope(req) && (req.postData() ?? "").includes("e2e-sentry-check"),
  );

  await page.goto("/turing-machine?private=1#m=private-share-payload");
  await page.waitForLoadState("networkidle");
  await page.addScriptTag({ content: 'setTimeout(() => { throw new Error("e2e-sentry-check"); });' });
  await sent;

  const all = bodies.join("\n");
  expect(all).toContain("e2e-sentry-check");
  expect(all).not.toContain("private-share-payload");
  expect(all).not.toContain("private=1");
});
