import { expect, test } from "@playwright/test";

const tools = [
  { slug: "turing-machine", title: "Turing machine" },
  { slug: "logic-proof", title: "Formula checker" },
  { slug: "event-calendar", title: "Event calendar" },
];

test("home page lists tools", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Philosophy Tools" })).toBeVisible();
  await page.getByRole("link", { name: "All tools" }).click();
  await expect(page).toHaveURL(/\/tools$/);
});

test("footer states the privacy position", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("privacy-note")).toContainText("No cookies");
});

test("directory links to every tool", async ({ page }) => {
  await page.goto("/tools");
  for (const t of tools) {
    await expect(page.getByRole("link", { name: new RegExp(t.title) })).toHaveAttribute("href", `/tools/${t.slug}`);
  }
});

for (const t of tools) {
  test(`${t.slug} page loads`, async ({ page }) => {
    await page.goto(`/tools/${t.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: t.title })).toBeVisible();
  });
}

test("turing machine runs to halt", async ({ page }) => {
  await page.goto("/tools/turing-machine");
  await page.getByRole("button", { name: "Run to halt" }).click();
  await expect(page.getByTestId("tm-status")).toContainText("step 6 (halted)");
});

test("formula checker reports well-formedness", async ({ page }) => {
  await page.goto("/tools/logic-proof");
  const input = page.getByLabel("Formula");
  await input.fill("p -> q");
  await expect(page.getByTestId("formula-result")).toHaveText("Well-formed: (p → q)");
  await input.fill("p ->");
  await expect(page.getByTestId("formula-result")).toContainText("Not well-formed");
});

test("event calendar is server-rendered", async ({ request }) => {
  const res = await request.get("/tools/event-calendar");
  expect(await res.text()).toContain("Sample workshop on philosophy of logic");
});

test("unknown pages return 404", async ({ page }) => {
  const res = await page.goto("/no-such-page");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});

test("health endpoint reports status and version", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBe(true);
  const body = (await res.json()) as { status: string; version: string };
  expect(body.status).toBe("ok");
  expect(body.version).toBeTruthy();
});
