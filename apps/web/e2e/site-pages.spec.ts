import { expect, test, type Page } from "@playwright/test";

test("the masthead links to About, and About has the bio", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "About" })).toBeVisible();
  await expect(page.getByTestId("about-bio")).toContainText("Brendan Ritchie");
  await expect(page).toHaveTitle("About · Philosophy Tools");
  await expect(page.getByTestId("about-licence")).toContainText("MIT licence");
  await expect(page.getByTestId("about-licence")).toContainText("Creative Commons Attribution 4.0");
});

test("the footer links to About, Privacy, feedback and the source", async ({ page }) => {
  await page.goto("/turing-machine");
  const footer = page.getByRole("navigation", { name: "Site" });
  await expect(footer.getByRole("link", { name: "Source on GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/bhritchie/philosophy-tools",
  );
  await expect(footer.getByRole("link", { name: "Send feedback" })).toHaveAttribute("href", "/feedback");
  await expect(footer.getByRole("link", { name: "Licence" })).toHaveAttribute("href", "/about#licence");
  await footer.getByRole("link", { name: "Privacy" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible();
  await expect(page.getByTestId("privacy-updated")).toContainText("Last updated");
  await expect(page.getByText("Cloudflare Web Analytics")).toBeVisible();
});

test("pages carry share-preview tags and a canonical URL", async ({ page }) => {
  await page.goto("/turing-machine");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://philosophy.tools/turing-machine");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "Turing machine");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", "https://philosophy.tools/og.png");
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  const image = await page.request.get("/og.png");
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toBe("image/png");
});

test("the sitemap lists launched pages and robots.txt points to it", async ({ request }) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  expect(sitemap.headers()["content-type"]).toContain("application/xml");
  const xml = await sitemap.text();
  expect(xml).toContain("<loc>https://philosophy.tools/about</loc>");
  expect(xml).toContain("<loc>https://philosophy.tools/turing-machine</loc>");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Sitemap: https://philosophy.tools/sitemap.xml");
  expect(robots).toContain("Content-Signal: search=yes, ai-input=yes, ai-train=no");
});

test("pages are sent with security headers", async ({ request }) => {
  const res = await request.get("/about");
  const headers = res.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["strict-transport-security"]).toContain("max-age=");
  expect(headers["content-security-policy-report-only"]).toContain("frame-ancestors 'none'");
});

/** Collects what the report-only CSP would have blocked. */
async function cspViolations(page: Page, path: string): Promise<string[]> {
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      (window as unknown as { __csp: string[] }).__csp.push(`${e.effectiveDirective} ${e.blockedURI}`);
    });
  });
  await page.goto(path);
  if (path === "/feedback") {
    // Turnstile keeps the network busy; its token means its script and frame have loaded.
    await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", { timeout: 15_000 });
  } else {
    await page.waitForLoadState("networkidle");
  }
  return page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
}

for (const path of ["/", "/about", "/turing-machine", "/begriffsschrift", "/feedback"]) {
  test(`the content security policy would block nothing on ${path}`, async ({ page }) => {
    expect(await cspViolations(page, path)).toEqual([]);
  });
}
