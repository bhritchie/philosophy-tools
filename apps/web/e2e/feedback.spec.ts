import { expect, test } from "@playwright/test";

// Sending saves a row, so it runs against local builds and PR previews (which
// use Turnstile's dummy keys and the preview database), never production.
const isProduction = /^https:\/\/philosophy\.tools\b/.test(process.env.E2E_BASE_URL ?? "");

test("the footer links to the feedback form, whose controls are labelled", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Send feedback" }).click();
  await expect(page).toHaveURL(/\/feedback$/);
  await expect(page.getByRole("heading", { level: 1, name: "Feedback" })).toBeVisible();
  await expect(page.getByLabel("What is it about?")).toBeVisible();
  await expect(page.getByLabel("Which tool?")).toHaveValue("");
  await expect(page.getByLabel("Your feedback")).toBeVisible();
  await expect(page.getByLabel(/^Email/)).toBeVisible();
  await expect(page.getByTestId("feedback-privacy")).toContainText("never your email");
});

test("a tool page's feedback link picks that tool", async ({ page }) => {
  await page.goto("/turing-machine");
  await page.getByRole("link", { name: "Send feedback on this tool" }).click();
  await expect(page).toHaveURL(/\/feedback\?tool=turing-machine$/);
  await expect(page.getByLabel("Which tool?")).toHaveValue("turing-machine");
});

test("sending feedback shows a reference", async ({ page }) => {
  test.skip(isProduction, "Never sends feedback to production.");
  await page.goto("/feedback?tool=begriffsschrift");
  await page.getByLabel("What is it about?").selectOption("other");
  await page.getByLabel("Your feedback").fill("Automated test from the Playwright suite; please ignore.");
  // The dummy Turnstile key passes at once and fills in its hidden token.
  await expect(page.locator('input[name="cf-turnstile-response"]')).not.toHaveValue("", { timeout: 15_000 });
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(page.getByTestId("feedback-sent")).toBeVisible();
  await expect(page.getByTestId("feedback-ref")).toHaveText(/^F-\d{4,}$/);
});
