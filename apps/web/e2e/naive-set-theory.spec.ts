import { expect, test } from "@playwright/test";

test.describe("Illustrations to accompany Halmos’ Naive Set Theory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tools/naive-set-theory");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Illustrations to accompany");
  });

  test("shows the first six chapters in order with numbered figures", async ({ page }) => {
    const titles = page.locator("section[data-chapter] h2");
    await expect(titles).toHaveText([
      "The Axiom of Extension",
      "The Axiom of Specification",
      "Unordered Pairs",
      "Unions and Intersections",
      "Complements and Powers",
      "Ordered Pairs",
    ]);
    await expect(page.getByTestId("figure-6.2")).toBeVisible();
  });

  test("jumps to a chapter from the contents", async ({ page, isMobile }) => {
    if (isMobile) {
      await page.getByRole("combobox", { name: "Chapter" }).selectOption("5");
    } else {
      await page.getByRole("navigation", { name: "Chapters" }).getByRole("link", { name: /Complements and Powers/ }).click();
      await expect(page.getByRole("link", { name: /Complements and Powers/ })).toHaveAttribute("aria-current", "location");
    }
    await expect(page).toHaveURL(/#chapter-5$/);
    await expect(page.getByRole("heading", { name: "Complements and Powers" })).toBeInViewport();
  });

  test("compares two sets by their members", async ({ page }) => {
    const verdict = page.getByTestId("same-set-verdict");
    await expect(verdict).toContainText("The same set.");
    await page.getByRole("textbox", { name: "Right set" }).fill("{a, b}");
    await expect(verdict).toContainText("Different sets. c belongs to the left set but not to the right.");
    await page.getByRole("button", { name: "∅ and {∅}" }).click();
    await expect(verdict).toContainText("∅ belongs to the right set but not to the left.");
  });

  test("carves out a subset by a condition", async ({ page }) => {
    await expect(page.getByTestId("specification-result")).toHaveText("{x ∈ A : x is prime} = {2, 3, 5, 7, 11}");
    await page.getByRole("radio", { name: "x ≠ x" }).check();
    await expect(page.getByTestId("specification-result")).toHaveText("{x ∈ A : x ≠ x} = ∅");
  });

  test("shades a Venn diagram from an expression", async ({ page }) => {
    const field = page.getByRole("textbox", { name: "Expression in A, B, C" });
    const diagram = page.getByTestId("venn-explorer-diagram");
    await expect(diagram.locator("[data-region]")).toHaveCount(3);
    await field.fill("A ∪ B ∩ C");
    await expect(page.getByTestId("venn-explorer-status")).toContainText("Add brackets");
    await field.fill("(a | b)'");
    await expect(page.getByTestId("venn-explorer-status")).toContainText("(A ∪ B)′");
    await expect(diagram.getByRole("img")).toHaveAttribute("aria-label", /Shaded: outside A, B\.$/);
  });

  test("draws the power set and pairs", async ({ page }) => {
    await expect(page.getByTestId("power-set-count")).toContainText("3 members, 8 subsets");
    await page.getByRole("group", { name: "Members of the set" }).getByRole("button", { name: "{a,b,c,d}" }).click();
    await expect(page.getByTestId("power-set-count")).toContainText("4 members, 16 subsets");
    await page.getByRole("button", { name: "(3, y)" }).click();
    await expect(page.getByTestId("product-pair").getByRole("img")).toHaveAttribute("aria-label", "{{3}, {3, y}}");
  });

  test("shows the distributive law step by step three ways", async ({ page }) => {
    const strip = page.getByTestId("steps-strip");
    await expect(strip.getByRole("img")).toHaveCount(5);
    await expect(strip).toContainText("Keep only what A and B ∪ C share");
    await expect(strip).toContainText("Join A ∩ B and A ∩ C");

    await expect(page.getByTestId("steps-layered").getByRole("img")).toHaveCount(2);

    const through = page.getByTestId("steps-through");
    await expect(through).toContainText("Press Next to start.");
    await through.getByRole("button", { name: "Next" }).click();
    await expect(through).toContainText("Step 1 of 2. Join B and C.");
    await expect(through).toContainText("Step 1 of 3. Keep only what A and B share.");
    await through.getByRole("button", { name: "Next" }).click();
    await through.getByRole("button", { name: "Next" }).click();
    await expect(through).toContainText("Step 2 of 2. Keep only what A and B ∪ C share. Done.");
    await expect(through).toContainText("Step 3 of 3. Join A ∩ B and A ∩ C.");
    await expect(through.getByRole("button", { name: "Next" })).toBeDisabled();
  });
});
