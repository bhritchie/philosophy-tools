import { expect, test } from "@playwright/test";

const tools = [{ slug: "turing-machine", title: "Turing machine" }];

test("home page lists the tool, with no tools or all-tools links", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Philosophy Tools" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Turing machine/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /^(Tools|All tools)$/ })).toHaveCount(0);
});

test("home page says the site is under construction", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("construction-notice")).toContainText("Check back soon");
});

test("footer credits the creator with a link to bhritchie.com", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Brendan Ritchie" })).toHaveAttribute("href", "https://bhritchie.com");
});

test("home page links to the Turing machine page, which is marked under construction", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Turing machine/ }).click();
  await expect(page).toHaveURL(/\/tools\/turing-machine$/);
  await expect(page.getByTestId("construction-notice")).toContainText("Under construction");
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
