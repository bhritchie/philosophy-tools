import { expect, test } from "@playwright/test";

test.describe("Stoic logic", () => {
  test("recognises an indemonstrable and writes its mode", async ({ page }) => {
    await page.goto("/stoic-logic#analyse");
    await expect(page.getByTestId("sl-verdict")).toHaveText("A first indemonstrable");
    await expect(page.getByTestId("sl-mode")).toHaveText("If the first, the second; the first; therefore the second.");
    await expect(page.getByTestId("sl-symbols")).toHaveText("p → q, p ⊢ q");
  });

  test("analyses Chrysippus’ dog with the themata", async ({ page }) => {
    await page.goto("/stoic-logic#analyse");
    await page.getByTestId("sl-example").selectOption("dog");
    await expect(page.getByTestId("sl-verdict")).toHaveText("A syllogism");
    const analysis = page.getByTestId("sl-analysis");
    await expect(analysis).toContainText("Third thema");
    await expect(analysis.getByText("Fifth indemonstrable")).toHaveCount(2);
    await page.getByTestId("sl-style").selectOption("symbols");
    await expect(analysis).toContainText("p ⊻ q ⊻ r, ¬p ⊢ q ⊻ r");
  });

  test("typing an invalid argument gives a counterexample", async ({ page }) => {
    await page.goto("/stoic-logic#analyse");
    const input = page.getByRole("textbox", { name: "Argument" });
    await input.fill("p → q\nq\ntherefore p");
    await expect(page.getByTestId("sl-verdict")).toHaveText("Not valid");
    await expect(page.getByTestId("sl-counterexample")).toContainText("false");
    await input.fill("p → q\nq");
    await expect(page.getByTestId("sl-error")).toContainText("Add a conclusion");
    await expect(input).toHaveAttribute("aria-invalid", "true");
  });

  test("a Learn button opens an example; Conditionals compares Philo and Diodorus", async ({ page }) => {
    await page.goto("/stoic-logic");
    await page.getByRole("button", { name: "Try it: a redundant premiss" }).click();
    await expect(page).toHaveURL(/#analyse$/);
    await expect(page.getByTestId("sl-verdict")).toHaveAttribute("data-verdict", "redundant");
    await page.getByRole("tab", { name: "Conditionals" }).click();
    await expect(page.getByTestId("sl-diodorus")).toContainText("false. At moment 4");
    await page.getByRole("button", { name: "Consequent at moment 4: false" }).click();
    await expect(page.getByTestId("sl-diodorus")).toContainText("true.");
    await expect(page.getByTestId("sl-philo-3")).toHaveText("true");
  });

  test("a copied link reopens the argument", async ({ page }) => {
    await page.goto("/stoic-logic#analyse");
    await page.getByRole("textbox", { name: "Argument" }).fill("p ⊻ q\n¬q\n∴ p");
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page).toHaveURL(/#analyse&s=/);
    const url = page.url();
    await page.goto("about:blank");
    await page.goto(url);
    await expect(page.getByRole("textbox", { name: "Argument" })).toHaveValue("p ⊻ q\n¬q\n∴ p");
    await expect(page.getByTestId("sl-verdict")).toHaveText("A fifth indemonstrable");
  });
});
