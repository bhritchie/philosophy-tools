import { expect, test } from "@playwright/test";

test.describe("Truth trees", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/truth-trees");
    // Wait for hydration before using the controls.
    await expect(page.getByTestId("tt-root")).toHaveAttribute("data-hydrated", "true");
    await expect(page.getByRole("tab", { name: "Tree" })).toHaveAttribute("aria-selected", "true");
  });

  test("applies a rule by clicking a line and finds a counterexample", async ({ page }) => {
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveValue("affirming");
    await page.getByRole("button", { name: /Line 1: P → Q, premise\. Apply its rule\./ }).click();
    await expect(page.getByTestId("tt-message")).toHaveText("Line 1 (→): branched.");
    // P → Q, Q, ¬P: both branches stay open.
    await expect(page.getByTestId("tt-closed")).toHaveCount(0);
    await expect(page.getByTestId("tt-open")).toHaveCount(2);
    await expect(page.getByTestId("tt-verdict")).toContainText("So the argument is invalid.");
    await expect(page.getByTestId("tt-model")).toContainText("P false, Q true");
    await expect(page.getByTestId("tt-checked")).toContainText("Checked:");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByTestId("tt-open")).toHaveCount(0);

    await page.getByRole("combobox", { name: "Example" }).selectOption("mp");
    await page.getByRole("button", { name: "Next step" }).click();
    await expect(page.getByTestId("tt-closed")).toHaveCount(2);
    await expect(page.getByTestId("tt-verdict")).toContainText("So the argument is valid");
  });

  test("types an argument, finishes it, and shares it", async ({ page }) => {
    await page.getByTestId("tt-premises").fill("forall x (Fx -> Gx)\nFa");
    await page.getByTestId("tt-conclusion").fill("Ga");
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveValue("");
    await page.getByRole("button", { name: "Finish" }).click();
    await expect(page.getByTestId("tt-verdict")).toContainText("So the argument is valid");
    await expect(page.getByTestId("tt-tree")).toContainText("Fa → Ga");

    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page).toHaveURL(/#a=/);
    await page.reload();
    await expect(page.getByTestId("tt-message")).toHaveText("Opened the argument from this link.");
    await expect(page.getByTestId("tt-conclusion")).toHaveValue("Ga");
  });

  test("asks for a name when instantiating a universal", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("instance");
    await page.getByRole("button", { name: /Line 1: ∀x\(Fx → Gx\)/ }).click();
    await page.getByRole("group", { name: "Choose a name" }).getByRole("button", { name: "a", exact: true }).click();
    await expect(page.getByTestId("tt-message")).toHaveText("Line 1 (∀): wrote the instance for a.");
    await expect(page.getByTestId("tt-line-4")).toContainText("Fa → Ga");
  });

  test("shows errors with their column", async ({ page }) => {
    await page.getByTestId("tt-conclusion").fill("(P");
    await expect(page.getByTestId("tt-conclusion-error")).toHaveText("Column 1: This bracket is never closed.");
    await page.getByTestId("tt-premises").fill("Fx");
    await expect(page.getByTestId("tt-premise-error")).toContainText("Premise 1, column 2:");
  });

  test("says when a tree is still growing", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("all-exists");
    await page.getByRole("button", { name: "Finish" }).click();
    await expect(page.getByTestId("tt-verdict")).toContainText("Still growing after 150 steps.");
  });

  test("the Learn tab follows Jeffrey and opens examples", async ({ page }) => {
    await page.getByRole("tab", { name: "Learn" }).click();
    await expect(page).toHaveURL(/#learn$/);
    await expect(page.getByRole("heading", { name: "Growing a tree" })).toBeVisible();
    await expect(page.getByTestId("tt-further-reading")).toContainText("Formal Logic: Its Scope and Limits");
    await page.getByRole("button", { name: "Open “All F are G, all G are H” in the tree" }).click();
    await expect(page.getByRole("tab", { name: "Tree" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveValue("barbara");
  });
});
