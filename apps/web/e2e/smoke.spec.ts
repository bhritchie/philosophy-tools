import { expect, test } from "@playwright/test";

const tools = [
  { slug: "turing-machine", title: "Turing machine" },
  { slug: "begriffsschrift", title: "Begriffsschrift" },
];

test("home page lists the tool, with no tools or all-tools links", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Philosophy Tools" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Turing machine/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /^(Tools|All tools)$/ })).toHaveCount(0);
});

test("home page says the site is under construction, without the old copy", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("construction-notice")).toContainText("under construction");
  await expect(page.getByText("Check back soon")).toHaveCount(0);
  await expect(page.getByText("Every tool will work without an account")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Coming first" })).toHaveCount(0);
});

test("home cards are compact: one-line summary and a Draft tag", async ({ page }) => {
  await page.goto("/");
  const card = page.locator('[data-testid="tool-card"][data-slug="turing-machine"]');
  await expect(card).toContainText("A simulator for the machines of Turing’s “On Computable Numbers”");
  await expect(card).toContainText("Draft");
  await expect(card).not.toContainText("m-functions included");
});

test("home page previews in-progress tools as unlinked, unstarrable cards after the live ones", async ({ page }) => {
  await page.goto("/");
  const soon = page.getByTestId("coming-soon-card");
  expect(await soon.count()).toBeGreaterThan(0);
  const first = soon.first();
  await expect(first).toContainText("Coming soon");
  await expect(first.getByRole("link")).toHaveCount(0);
  await expect(first.getByRole("button")).toHaveCount(0);
  // Live cards come first: the last list item is a coming-soon card, and no
  // coming-soon card is followed by a live one.
  const items = page.locator('section[aria-label="Tools"] > ul > li');
  const ids = await items.evaluateAll((els) => els.map((el) => el.getAttribute("data-testid")));
  expect(ids.indexOf("coming-soon-card")).toBe(ids.length - (await soon.count()));
  expect(ids.slice(0, ids.indexOf("coming-soon-card")).every((id) => id === "tool-card")).toBe(true);
});

test("home page lists every tool", async ({ page }) => {
  await page.goto("/");
  for (const t of tools) {
    await expect(page.getByRole("link", { name: new RegExp(t.title) })).toHaveAttribute("href", `/${t.slug}`);
  }
});

test("footer credits the creator with a link to bhritchie.com", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Brendan Ritchie" })).toHaveAttribute("href", "https://bhritchie.com");
});

test("home page links to the Turing machine page, which is marked under construction", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Turing machine/ }).click();
  await expect(page).toHaveURL(/\/turing-machine$/);
  await expect(page.getByTestId("construction-notice")).toContainText("Under construction");
  await expect(page.getByTestId("construction-notice")).toContainText(
    "This is a draft and has not been checked for correctness",
  );
});

test("footer has no privacy disclaimer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("No cookies")).toHaveCount(0);
});

test("old /tools URLs redirect, keeping the query and share fragment", async ({ page, request }) => {
  const res = await request.get("/tools/turing-machine?x=1", { maxRedirects: 0 });
  expect(res.status()).toBe(301);
  expect(res.headers()["location"]).toMatch(/\/turing-machine\?x=1$/);
  const index = await request.get("/tools", { maxRedirects: 0 });
  expect(index.status()).toBe(301);
  expect(new URL(index.headers()["location"] ?? "", "http://x").pathname).toBe("/");
  await page.goto("/tools/begriffsschrift#p=5");
  await expect(page).toHaveURL(/\/begriffsschrift#p=5$/);
});

test("starring a tool on its page moves it to the front of the home list", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByTestId("tool-card");
  await expect(cards.first()).toHaveAttribute("data-slug", tools[0]!.slug);
  const last = tools[tools.length - 1]!;
  await page.goto(`/${last.slug}`);
  const star = page.getByRole("button", { name: `Star ${last.title}` });
  await expect(star).toHaveAttribute("aria-pressed", "false");
  await star.click();
  await expect(star).toHaveAttribute("aria-pressed", "true");
  await page.goto("/");
  await expect(cards.first()).toHaveAttribute("data-slug", last.slug);
  await expect(page.getByRole("button", { name: `Star ${last.title}` })).toHaveAttribute("aria-pressed", "true");
});

test("starring from the home page reorders the list and survives a reload", async ({ page }) => {
  await page.goto("/");
  const last = tools[tools.length - 1]!;
  const cards = page.getByTestId("tool-card");
  await page.getByRole("button", { name: `Star ${last.title}` }).click();
  await expect(cards.first()).toHaveAttribute("data-slug", last.slug);
  await page.reload();
  await expect(cards.first()).toHaveAttribute("data-slug", last.slug);
  await page.getByRole("button", { name: `Star ${last.title}` }).click();
  await expect(cards.first()).toHaveAttribute("data-slug", tools[0]!.slug);
});

for (const t of tools) {
  test(`${t.slug} page loads`, async ({ page }) => {
    await page.goto(`/${t.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: t.title })).toBeVisible();
  });
}

test("Syllogistic is merged but not launched: a coming-soon card at home, the page at its URL", async ({ page }) => {
  await page.goto("/");
  const card = page.locator('[data-testid="coming-soon-card"][data-slug="syllogistic"]');
  await expect(card).toContainText("A checker for Aristotelian logic");
  await expect(card.getByRole("link")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Syllogistic/ })).toHaveCount(0);
  await page.goto("/syllogistic");
  await expect(page.getByRole("heading", { level: 1, name: "Syllogistic" })).toBeVisible();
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

test("header shows the turnstile logo and wordmark, linking home", async ({ page }) => {
  await page.goto("/turing-machine");
  const home = page.getByRole("link", { name: "philosophy.tools home" });
  await expect(home).toHaveAttribute("href", "/");
  await expect(home.locator("svg")).toBeVisible();
  await expect(home.getByTestId("wordmark")).toHaveText("philosophy.tools");
});

test("favicons and the app icon are linked and served", async ({ page, request }) => {
  await page.goto("/");
  for (const [sel, type] of [
    ['link[rel="icon"][href="/favicon.ico"]', "image/"],
    ['link[rel="icon"][href="/favicon.svg"]', "image/svg+xml"],
    ['link[rel="apple-touch-icon"][href="/apple-touch-icon.png"]', "image/png"],
  ] as const) {
    const href = await page.locator(sel).getAttribute("href");
    expect(href).toBeTruthy();
    const res = await request.get(href!);
    expect(res.ok()).toBe(true);
    expect(res.headers()["content-type"]).toContain(type);
  }
});
