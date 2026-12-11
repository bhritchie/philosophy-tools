import { expect, test } from "@playwright/test";

test.describe("Begriffsschrift", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tools/begriffsschrift");
    // Wait for hydration: the diagram's first node is focusable.
    await expect(page.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1);
  });

  test("opens on Proposition 58 with its concavity and readings", async ({ page }) => {
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveValue("bs58");
    const diagram = page.getByTestId("bs-diagram");
    await expect(diagram).toContainText("𝔞");
    await expect(diagram).toContainText("f(c)");
    await expect(page.getByTestId("bs-tidy")).toHaveText("∀a f(a) → f(c)");
    await expect(page.getByTestId("bs-description")).toHaveText(
      "Judgement: if (for every Gothic a, f of Gothic a), then f of c.",
    );
  });

  test("redraws as you type, explains the rewrites, and reads the result back", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Formula in modern notation" });
    await input.fill("some x (Px & Wx)");
    await expect(page.getByTestId("bs-literal")).toHaveText("¬∀x¬¬(Px → ¬Wx)");
    await expect(page.getByTestId("bs-tidy")).toHaveText("∃x(Px ∧ Wx)");
    await expect(page.getByTestId("bs-rewrites")).toContainText("∃x A becomes ¬∀x¬A");
    await expect(page.getByTestId("bs-rewrites")).toContainText("A ∧ B becomes ¬(A → ¬B)");
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveValue("");
  });

  test("shows errors with their column and keeps the last diagram", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Formula in modern notation" });
    await input.fill("a → (b");
    await expect(page.getByTestId("bs-error")).toContainText("Column 5: This bracket is never closed.");
    await expect(input).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByTestId("bs-tidy")).toHaveText("∀a f(a) → f(c)");
  });

  test("the symbol buttons insert at the cursor", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Formula in modern notation" });
    await input.fill("ab");
    await input.press("ArrowLeft");
    await page.getByRole("button", { name: "Insert if–then" }).click();
    await expect(input).toHaveValue("a→b");
  });

  test("the keyboard walks the diagram and highlights the reading", async ({ page }) => {
    const first = page.locator('[role="treeitem"][tabindex="0"]');
    await first.focus();
    await expect(first).toHaveAttribute("aria-label", /^Condition stroke: if/);
    await page.keyboard.press("ArrowDown");
    const second = page.locator('[role="treeitem"][tabindex="0"]');
    await expect(second).toHaveAttribute("aria-label", "Supercomponent, content: f of c");
    await expect(second).toBeFocused();
    await expect(page.getByTestId("bs-tidy").locator(".text-primary")).toHaveText("f(c)");
  });

  test("the judgement stroke can be turned off", async ({ page }) => {
    await page.getByRole("checkbox", { name: /Judgement stroke/ }).uncheck();
    await expect(page.getByTestId("bs-description")).toHaveText(/^Content, not asserted:/);
    await expect(page.getByTestId("bs-latex")).toContainText("\\BGcontent");
  });

  test("gives LaTeX for the begriff package", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("bs1");
    await expect(page.getByTestId("bs-latex")).toContainText(
      "\\[ \\BGassert \\BGconditional{\\BGterm{a}}{\\BGconditional{\\BGterm{b}}{\\BGterm{a}}} \\]",
    );
  });

  test("share links reopen the formula", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("textbox", { name: "Formula in modern notation" }).fill("a ↔ b");
    await page.getByRole("checkbox", { name: /Judgement stroke/ }).uncheck();
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByTestId("bs-message")).toContainText("Link copied");
    const url = page.url();
    expect(url).toMatch(/#f=/);
    await page.goto("about:blank");
    await page.goto(url);
    await expect(page.getByTestId("bs-message")).toContainText("Opened the formula from this link.");
    await expect(page.getByRole("textbox", { name: "Formula in modern notation" })).toHaveValue("a ↔ b");
    await expect(page.getByTestId("bs-tidy")).toHaveText("a ↔ b");
    await expect(page.getByRole("checkbox", { name: /Judgement stroke/ })).not.toBeChecked();
  });

  test("downloads an SVG", async ({ page }) => {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Download SVG" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("proposition-58.svg");
  });
});
