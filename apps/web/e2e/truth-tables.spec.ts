import { expect, test } from "@playwright/test";

test.describe("Truth tables", () => {
  test("shows as a coming-soon card on the home page", async ({ page }) => {
    await page.goto("/");
    const card = page.getByTestId("coming-soon-card").filter({ hasText: "Truth tables" });
    await expect(card).toBeVisible();
    await expect(card.getByRole("link")).toHaveCount(0);
  });

  test("checks an argument and marks its counterexample", async ({ page }) => {
    await page.goto("/truth-tables#table");
    const input = page.getByRole("textbox", { name: "Formulas, one per line" });
    await expect(page.getByTestId("tt-validity")).toContainText("Valid.");
    await input.fill("p → q\nq\n∴ p");
    await expect(page.getByTestId("tt-validity")).toContainText("Invalid. Row 3 makes every premise true");
    await expect(page.getByTestId("tt-validity")).toContainText("p false, q true");
    await expect(page.getByTestId("tt-counterexample")).toHaveCount(1);
    await expect(page.getByTestId("tt-table").locator("tbody tr")).toHaveCount(4);
  });

  test("reads ASCII, reports errors and keeps the last table", async ({ page }) => {
    await page.goto("/truth-tables#table");
    const input = page.getByRole("textbox", { name: "Formulas, one per line" });
    await input.fill("~(p & q)\n-p v -q");
    await expect(page.getByTestId("tt-equivalence")).toContainText("Equivalent: ¬(p ∧ q) and ¬p ∨ ¬q have the same column.");
    await expect(page.getByTestId("tt-consistency")).toContainText("Consistent.");
    await input.fill("p ∧");
    await expect(page.getByTestId("tt-errors")).toContainText("Column 4: The formula is incomplete.");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByTestId("tt-table")).toBeVisible();
  });

  test("switches layout and notation", async ({ page }) => {
    await page.goto("/truth-tables#table");
    await page.getByRole("textbox", { name: "Formulas, one per line" }).fill("p ∨ ¬p");
    await expect(page.getByTestId("tt-status")).toContainText("is a tautology: true in 2 of 2 rows");
    await page.getByTestId("tt-notation").selectOption("polish");
    await expect(page.getByTestId("tt-status")).toContainText("ApNp");
    await page.getByTestId("tt-layout").selectOption("formulas");
    await expect(page.getByTestId("tt-table").locator("thead tr").nth(1)).toContainText("ApNp");
  });

  test("finds a formula for a column and checks it in the table", async ({ page }) => {
    await page.goto("/truth-tables#find");
    await expect(page.getByTestId("tt-find-name")).toContainText("Exclusive or");
    // Negating exclusive or gives the biconditional.
    await page.getByRole("button", { name: "Negate" }).click();
    await expect(page.getByTestId("tt-out-1")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("tt-find-name")).toContainText("Biconditional");
    await expect(page.getByTestId("tt-find-shortest")).toHaveText("(p ∧ q) ∨ (¬p ∧ ¬q)");
    await page.getByRole("button", { name: "Check all three in the table" }).click();
    await expect(page).toHaveURL(/#table$/);
    await expect(page.getByTestId("tt-equivalence")).toContainText("Equivalent:");
  });

  test("Learn’s Try it buttons open the table", async ({ page }) => {
    await page.goto("/truth-tables");
    await page.getByRole("button", { name: "Try it: affirming the consequent" }).click();
    await expect(page).toHaveURL(/#table$/);
    await expect(page.getByTestId("tt-validity")).toContainText("Invalid.");
  });

  test("a copied link reopens the inputs", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/truth-tables#table");
    await page.getByRole("textbox", { name: "Formulas, one per line" }).fill("p ↑ q");
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page).toHaveURL(/#table&s=/);
    const url = page.url();
    const fresh = await context.newPage();
    await fresh.goto(url);
    await expect(fresh.getByRole("textbox", { name: "Formulas, one per line" })).toHaveValue("p ↑ q");
  });
});
