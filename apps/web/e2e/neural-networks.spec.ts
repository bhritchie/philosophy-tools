import { type Page, expect, test } from "@playwright/test";

async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByTestId("nn-root")).toHaveAttribute("data-hydrated", "1");
}

test.describe("Neural networks", () => {
  test("is merged but not launched: a coming-soon card at home, working at its URL", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('[data-testid="coming-soon-card"][data-slug="neural-networks"]')).toBeVisible();
    await expect(page.locator('a[href="/neural-networks"]')).toHaveCount(0);
    await open(page, "/neural-networks");
    await expect(page.getByRole("heading", { level: 1, name: "Neural networks" })).toBeVisible();
  });

  test("a McCulloch–Pitts neuron computes and, then or, as you change it", async ({ page }) => {
    await open(page, "/neural-networks");
    await expect(page.getByRole("tab", { name: /McCulloch–Pitts/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("nn-unit-name")).toContainText("and");
    await page.getByTestId("nn-input-A").click();
    await expect(page.getByTestId("nn-unit-status")).toContainText("The neuron is quiet.");
    await page.getByTestId("nn-input-B").click();
    await expect(page.getByTestId("nn-unit-status")).toContainText("The neuron fires.");
    await page.getByRole("button", { name: "Lower the threshold" }).click();
    await expect(page.getByTestId("nn-threshold")).toHaveText("1");
    await expect(page.getByTestId("nn-unit-name")).toContainText("A ∨ B");
  });

  test("shows that one neuron can’t compute exclusive or, and a net can", async ({ page }) => {
    await open(page, "/neural-networks");
    const grid = page.getByTestId("nn-realisable");
    await expect(grid.getByRole("button", { name: /exclusive or.*needs a net/ })).toBeDisabled();
    await expect(grid.getByRole("button", { name: /^and, A ∧ B: one neuron$/ })).toBeEnabled();

    await expect(page.getByTestId("nn-net")).toHaveValue("xor");
    // A ⊕ B arrives two steps after the inputs: A alone fires at step 1, so the output fires at step 3.
    const out = page.getByTestId("nn-row-out").locator("[data-fired]");
    await expect(out.nth(3)).toHaveAttribute("data-fired", "1");
    await expect(out.nth(2)).toHaveAttribute("data-fired", "0");
    await page.getByRole("button", { name: "Go to step 3" }).click();
    await expect(page.getByTestId("nn-neuron-out")).toHaveAttribute("data-fired", "1");
    // Editing the inputs reruns the net.
    await page.getByRole("button", { name: "A at step 1", exact: true }).click();
    await expect(out.nth(3)).toHaveAttribute("data-fired", "0");
  });

  test("a perceptron learns and, but never exclusive or", async ({ page }) => {
    await open(page, "/neural-networks#perceptron");
    await expect(page.getByRole("tab", { name: /Perceptron/ })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("nn-point")).toHaveCount(4);
    await page.getByRole("button", { name: "One pass" }).click();
    await expect(page.getByTestId("nn-last")).toBeVisible();
    await page.getByTestId("nn-run").click();
    await expect(page.getByTestId("nn-pc-status")).toContainText("Learned", { timeout: 20_000 });
    await expect(page.locator('[data-testid="nn-point"][data-correct="0"]')).toHaveCount(0);
    await expect(page.getByTestId("nn-line")).toBeVisible();

    await page.getByTestId("nn-data").selectOption("xor");
    for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "One pass" }).click();
    await expect(page.getByTestId("nn-pc-status")).toContainText("on the wrong side");
    await expect(page.getByTestId("nn-pc-status")).not.toContainText("Learned");
  });

  test("clicking the plane adds a point", async ({ page }) => {
    await open(page, "/neural-networks#perceptron");
    await expect(page.getByTestId("nn-point")).toHaveCount(4);
    await page.getByTestId("nn-plane").click({ position: { x: 20, y: 20 } });
    await expect(page.getByTestId("nn-point")).toHaveCount(5);
    await expect(page.getByTestId("nn-data")).toHaveValue("");
  });

  test("each model has checked further reading", async ({ page }) => {
    await open(page, "/neural-networks");
    await expect(page.getByTestId("nn-reading-mp")).toContainText("A logical calculus of the ideas immanent in nervous activity");
    await page.getByRole("tab", { name: /Perceptron/ }).click();
    await expect(page.getByTestId("nn-reading-perceptron")).toContainText("Psychological Review");
  });
});
