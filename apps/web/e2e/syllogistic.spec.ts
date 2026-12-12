import { expect, test } from "@playwright/test";

test.describe("Syllogistic", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/syllogistic#check");
    await expect(page.locator("[data-hydrated]")).toHaveCount(1);
  });

  test("opens on Barbara, valid on every reading", async ({ page }) => {
    await expect(page.getByTestId("sy-shape")).toContainText("First figure, AAA, Barbara");
    for (const p of ["nonempty", "modern", "medieval"]) {
      await expect(page.getByTestId(`sy-verdict-${p}`)).toContainText("Valid");
    }
    await expect(page.getByTestId("sy-letters")).toHaveText("MaP, SaM ∴ SaP");
    await expect(page.getByTestId("sy-fol")).toContainText("∀x(Mx → Px)");
  });

  test("Darapti depends on the assumptions and shows a counterexample", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("darapti");
    await expect(page.getByTestId("sy-verdict-nonempty")).toContainText("Valid");
    await expect(page.getByTestId("sy-verdict-modern")).toContainText("Invalid");
    await expect(page.getByTestId("sy-needs")).toContainText("valid only if there are unicorns");
    await page.getByTestId("sy-verdict-modern").click();
    await expect(page.getByRole("combobox", { name: "Assumptions" })).toHaveValue("modern");
    await expect(page.getByTestId("sy-verdict-text")).toContainText("Invalid on the modern reading: existential fallacy");
    await expect(page.getByTestId("sy-counterexample")).toBeVisible();
    await expect(page.getByTestId("sy-sets")).toContainText("unicorns = {}");
  });

  test("matches singular and plural terms", async ({ page }) => {
    await page
      .getByRole("textbox", { name: /Premises and conclusion/ })
      .fill("Every man is mortal\nAll Greeks are men\n∴ All Greeks are mortal");
    await expect(page.getByTestId("sy-shape")).toContainText("First figure, AAA, Barbara");
    await expect(page.getByTestId("sy-words")).toContainText("All men are mortal");
  });

  test("names the broken rule of an invalid argument", async ({ page }) => {
    await page.getByRole("textbox", { name: /Premises and conclusion/ }).fill("All dogs are mammals\nAll cats are mammals\n∴ All cats are dogs");
    await expect(page.getByTestId("sy-verdict-text")).toContainText("Invalid if every term names something: undistributed middle");
    await expect(page.getByTestId("sy-shape")).toContainText("Second figure, AAA");
    await page.getByText("Traditional rules").click();
    await expect(page.getByTestId("sy-rules")).toContainText("Broken: undistributed middle.");
  });

  test("offers both readings of an ambiguous line", async ({ page }) => {
    await page.getByRole("textbox", { name: /Premises and conclusion/ }).fill("All cats are not dogs\nAll pets are cats\n∴ No pets are dogs");
    await expect(page.getByTestId("sy-errors")).toContainText("Line 1:");
    await page.getByRole("button", { name: "Use “No cats are dogs”" }).click();
    await expect(page.getByTestId("sy-shape")).toContainText("Celarent");
  });

  test("picking a mood keeps the terms", async ({ page }) => {
    await page.getByRole("combobox", { name: "Mood" }).selectOption("Celarent");
    await expect(page.getByRole("textbox", { name: /Premises and conclusion/ })).toHaveValue(
      "No men are mortal\nAll Greeks are men\n∴ No Greeks are mortal",
    );
  });

  test("Aristotle’s letters and three figures only", async ({ page }) => {
    await page.getByRole("combobox", { name: "Letters" }).selectOption("Aab");
    await expect(page.getByTestId("sy-letters")).toHaveText("Aab, Abc ∴ Aac");
    await page.getByRole("checkbox", { name: "Aristotle’s three figures only" }).check();
    await expect(page.getByTestId("sy-mood-count")).toContainText("of 18");
  });

  test("reads predicate logic and opens it as a syllogism", async ({ page }) => {
    await page.getByRole("textbox", { name: "Formulas" }).fill("¬∃x(Mx ∧ ¬Px)\nall x (Sx -> Mx)\n∴ ∀x(Sx → Px)");
    await expect(page.getByTestId("sy-fol-lines")).toContainText("Line 1: All M are P");
    await expect(page.getByTestId("sy-fol-verdict")).toContainText("Valid");
    await page.getByRole("button", { name: "Check as a syllogism" }).click();
    await expect(page.getByTestId("sy-shape")).toContainText("Barbara");
    await page.getByRole("textbox", { name: "Formulas" }).fill("∀x∀y Rxy");
    await expect(page.getByTestId("sy-fol-lines")).toContainText("relates 2 things");
  });

  test("a share link restores the argument and settings", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    await page.getByRole("combobox", { name: "Example" }).selectOption("ferio");
    await page.getByRole("combobox", { name: "Assumptions" }).selectOption("medieval");
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByTestId("sy-message")).toContainText(/Link copied|Couldn’t copy/);
    await expect(page).toHaveURL(/#a=/);
    const url = page.url();
    await page.goto("about:blank");
    await page.goto(url);
    await expect(page.locator("[data-hydrated]")).toHaveCount(1);
    await expect(page.getByRole("textbox", { name: /Premises and conclusion/ })).toHaveValue(/No reptiles are warm-blooded/);
    await expect(page.getByRole("combobox", { name: "Assumptions" })).toHaveValue("medieval");
  });
});

test.describe("Syllogistic: Learn", () => {
  test("opens on Learn, and Try it opens an example in the checker", async ({ page }) => {
    await page.goto("/syllogistic");
    await expect(page.locator("[data-hydrated]")).toHaveCount(1);
    await expect(page.getByRole("tab", { name: "Learn" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Empty terms and existential import" })).toBeVisible();
    await expect(page.getByTestId("sy-further-reading")).toContainText("Prior Analytics");
    await page.getByRole("button", { name: /Try “All unicorns are horned…”/ }).click();
    await expect(page).toHaveURL(/#check$/);
    await expect(page.getByTestId("sy-shape")).toContainText("Darapti");
    await page.goBack();
    await expect(page.getByRole("tab", { name: "Learn" })).toHaveAttribute("aria-selected", "true");
  });

  test("the tabs work from the keyboard", async ({ page }) => {
    await page.goto("/syllogistic");
    await expect(page.locator("[data-hydrated]")).toHaveCount(1);
    await page.getByRole("tab", { name: "Learn" }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: "Check" })).toBeFocused();
    await expect(page.getByRole("textbox", { name: /Premises and conclusion/ })).toBeVisible();
  });
});
