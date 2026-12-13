import { expect, test } from "@playwright/test";

test.describe("Gödel numbering", () => {
  test("encodes a formula and decodes the number back", async ({ page }) => {
    await page.goto("/godel#encode");
    await page.getByTestId("gd-coding").selectOption("nagel-newman");
    const input = page.getByRole("textbox", { name: "Formula" });
    await input.fill("0 = 0");
    await expect(page.getByTestId("gd-number")).toHaveText("243000000");
    await expect(page.getByTestId("gd-positions").locator("tbody tr")).toHaveCount(3);
    await page.getByRole("button", { name: "Decode this number" }).click();
    await expect(page).toHaveURL(/#decode$/);
    await expect(page.getByTestId("gd-reading")).toContainText("A formula");
    await expect(page.getByTestId("gd-reading")).toContainText("0 = 0");
  });

  test("explains parse errors and missing signs", async ({ page }) => {
    await page.goto("/godel#encode");
    const input = page.getByRole("textbox", { name: "Formula" });
    await input.fill("0 = ");
    await expect(page.getByTestId("gd-error")).toHaveText("Column 5: The formula is incomplete.");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await page.getByTestId("gd-coding").selectOption("nagel-newman");
    await input.fill("∀x x = x");
    await expect(page.getByTestId("gd-error")).toContainText("write ¬∃x¬ instead");
  });

  test("codes Gödel’s own system P", async ({ page }) => {
    await page.goto("/godel#encode");
    await page.getByTestId("gd-coding").selectOption("godel-1931");
    await page.getByRole("textbox", { name: "Formula of Gödel’s system P" }).fill("x2(0)");
    await expect(page.getByTestId("gd-coded-string")).toHaveText("x₂(0)");
    await expect(page.getByTestId("gd-number")).toHaveAttribute("data-digits", "104");
  });

  test("says why a number is not a code", async ({ page }) => {
    await page.goto("/godel#decode");
    await page.getByTestId("gd-decode-coding").selectOption("prime");
    await page.getByRole("textbox", { name: "Number" }).fill("10");
    await expect(page.getByTestId("gd-decode-error")).toContainText("gap at position 2");
  });

  test("checks and numbers a proof", async ({ page }) => {
    await page.goto("/godel#proofs");
    const rules = page.getByTestId("gd-justification");
    await expect(rules).toHaveText(["Axiom 1", "Axiom 2", "Modus ponens, 1 and 2", "Axiom 1", "Modus ponens, 4 and 3"]);
    await expect(page.getByTestId("gd-proof-structure")).toContainText("its number of digits itself has about 1001 digits");
    await page.getByTestId("gd-proof-coding").selectOption("two-digit");
    await expect(page.getByTestId("gd-proof-number")).toBeVisible();
  });

  test("walks through the diagonal lemma", async ({ page }) => {
    await page.goto("/godel#diagonal");
    await page.getByTestId("gd-diagonal-coding").selectOption("two-digit");
    await page.getByTestId("gd-property-preset").selectOption("zero");
    await expect(page.getByTestId("gd-steps").locator("> li")).toHaveCount(1);
    for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Next step" }).click();
    await expect(page.getByTestId("gd-d")).toHaveText("D is d(241835191725) = 0");
    await expect(page.getByTestId("gd-diag-b")).toHaveText(await page.getByTestId("gd-d-number").textContent() ?? "");
    await expect(page.getByTestId("gd-verdict")).toContainText("diag(b) is exactly the number of D");
    await expect(page.getByTestId("gd-truth")).toContainText("D is false");
  });

  test("opens examples from Learn and shares a link", async ({ page }) => {
    await page.goto("/godel");
    await page.getByRole("button", { name: "Try it: “My number is even”, prime powers" }).click();
    await expect(page).toHaveURL(/#diagonal$/);
    await expect(page.getByTestId("gd-truth")).toContainText("D is true");
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page).toHaveURL(/#diagonal&s=/);
    await page.reload();
    await expect(page.getByTestId("gd-message")).toHaveText("Opened the link’s settings.");
    await expect(page.getByRole("textbox", { name: "A property of numbers, with x free" })).toHaveValue("∃y x = y + y");
  });

  test("/goedel redirects to /godel", async ({ page }) => {
    await page.goto("/goedel");
    await expect(page).toHaveURL(/\/godel$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gödel numbering");
  });
});
