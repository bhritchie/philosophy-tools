import { expect, test } from "@playwright/test";

test.describe("Illustrations to accompany Halmos’ Naive Set Theory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/naive-set-theory");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Illustrations to accompany");
    // Controls only respond once React has hydrated.
    await expect(page.locator('[data-hydrated="true"]')).toHaveCount(1);
  });

  test("shows the first six chapters as points with a summary each", async ({ page }) => {
    await expect(page.locator("section[data-chapter] h2")).toHaveText([
      "The Axiom of Extension",
      "The Axiom of Specification",
      "Unordered Pairs",
      "Unions and Intersections",
      "Complements and Powers",
      "Ordered Pairs",
    ]);
    const first = page.getByTestId("points-1").locator(":scope > li");
    await expect(first.first()).toContainText("A set has members");
    await expect(first.first().getByRole("img")).toHaveAttribute("aria-label", "{a, b, c}");
    for (let n = 1; n <= 6; n++) {
      await expect(page.getByRole("complementary", { name: `Chapter ${n} in short` })).toContainText("In short");
    }
    await expect(page.getByTestId("summary-6")).toContainText("(a, b) = {{a}, {a, b}}.");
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

  test("works out the laws step by step", async ({ page }) => {
    const law = page.getByTestId("points-4");
    await expect(law).toContainText("Keep only what A and B ∪ C share");
    await expect(law).toContainText("Join A ∩ B and A ∩ C");
    await expect(page.getByTestId("points-5")).toContainText("Take everything outside A ∪ B");
  });

  test("picks a pair in the product grid", async ({ page }) => {
    await page.getByRole("button", { name: "(3, y)" }).click();
    await expect(page.getByTestId("product-pair").getByRole("img")).toHaveAttribute("aria-label", "{{3}, {3, y}}");
  });
});
