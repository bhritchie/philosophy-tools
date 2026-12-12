import { expect, test } from "@playwright/test";

test.describe("Begriffsschrift", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tools/begriffsschrift#translate");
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
      "Judgement: if (for every 𝔞, f of 𝔞), then f of c.",
    );
  });

  test("redraws as you type, explains the rewrites, and reads the result back", async ({ page }) => {
    const input = page.getByRole("textbox", { name: "Formula in modern notation" });
    await input.fill("some x (Px & Wx)");
    await expect(page.getByTestId("bs-literal")).toHaveText("¬∀𝔵¬¬(P𝔵 → ¬W𝔵)");
    await expect(page.getByTestId("bs-tidy")).toHaveText("∃x(Px ∧ Wx)");
    await page.getByRole("button", { name: "How it was translated" }).click();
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

  test("edits the diagram from the keyboard, with undo", async ({ page }) => {
    const tidy = page.getByTestId("bs-tidy");
    await page.locator('[role="treeitem"][tabindex="0"]').focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("n");
    await expect(tidy).toHaveText("∀a f(a) → ¬f(c)");
    // Focus stays in the diagram, on the edited part.
    await expect(page.locator('[role="treeitem"][tabindex="0"]')).toBeFocused();
    await expect(page.getByTestId("bs-selected")).toContainText("¬f(c)");
    await page.keyboard.press("ControlOrMeta+z");
    await expect(tidy).toHaveText("∀a f(a) → f(c)");
    await page.getByRole("button", { name: "Redo" }).click();
    await expect(tidy).toHaveText("∀a f(a) → ¬f(c)");
  });

  test("the toolbar edits the selected part, and a part can be retyped", async ({ page }) => {
    const tidy = page.getByTestId("bs-tidy");
    await page.locator('[data-node="0.0"]').click();
    await page.getByRole("button", { name: "Add condition" }).click();
    await expect(tidy).toHaveText("∀a f(a) → p → f(c)");
    await page.keyboard.press("Enter");
    const part = page.getByTestId("bs-part");
    await expect(part).toHaveValue("p");
    await part.fill("g(c) ∧ h");
    await part.press("Enter");
    await expect(tidy).toHaveText("∀a f(a) → g(c) ∧ h → f(c)");
  });

  test("draws Grundgesetze value-ranges and compares the two notations", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("gg-v");
    await expect(page.getByTestId("bs-profile")).toHaveValue("1893");
    await expect(page.getByTestId("bs-diagram")).toContainText("ἐ");
    await expect(page.getByTestId("bs-latex")).toContainText("\\usepackage{grundgesetze}");
    await page.getByRole("checkbox", { name: "Show both notations" }).check();
    // Value-ranges have no 1879 form, so the other side explains why.
    await expect(page.getByTestId("bs-compare")).toContainText("belong to Grundgesetze");
    await page.getByRole("combobox", { name: "Example" }).selectOption("gg-contraposition");
    await expect(page.getByTestId("bs-diagram-other")).toBeVisible();
    await expect(page.getByTestId("bs-differences")).toContainText("truth-value");
  });

  test("reads a formula from begriff LaTeX", async ({ page }) => {
    await page.getByText("LaTeX", { exact: true }).click();
    await page.getByTestId("bs-latex-in").fill("\\[ \\BGassert \\BGconditional{\\BGterm{b}}{\\BGnot \\BGterm{a}} \\]");
    await page.getByRole("button", { name: "Read LaTeX" }).click();
    await expect(page.getByTestId("bs-tidy")).toHaveText("b → ¬a");
    await expect(page.getByTestId("bs-message")).toContainText("Read the formula from LaTeX");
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

  test("copies LaTeX from the icon on the field", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await expect(page.getByRole("button", { name: "Copy LaTeX" })).toBeHidden();
    await page.getByText("LaTeX", { exact: true }).click();
    await expect(page.getByRole("link", { name: "grundgesetze" })).toHaveAttribute("href", "https://ctan.org/pkg/grundgesetze");
    await page.getByRole("button", { name: "Copy LaTeX" }).click();
    await expect(page.getByTestId("bs-message")).toContainText("LaTeX copied");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("\\BGassert");
  });

  test("keeps the selected part outlined until it is cleared", async ({ page }) => {
    await expect(page.getByTestId("bs-diagram-selection")).toHaveCount(0);
    await page.locator('[data-node="0.0"]').click();
    await expect(page.getByTestId("bs-diagram-selection")).toHaveCount(1);
    await expect(page.getByTestId("bs-selected")).toContainText("f(c)");
    // Clicking elsewhere on the page doesn't lose the selection.
    await page.getByRole("heading", { name: "In Frege’s notation" }).click();
    await expect(page.getByTestId("bs-diagram-selection")).toHaveCount(1);
    await page.getByRole("button", { name: "Retype part" }).click();
    await expect(page.getByTestId("bs-part")).toHaveValue("f(c)");
    await page.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Clear the selection" }).click();
    await expect(page.getByTestId("bs-diagram-selection")).toHaveCount(0);
    await expect(page.getByText("Click part of the diagram to edit it.")).toBeVisible();
  });

  test("explains the example on request", async ({ page }) => {
    await expect(page.getByTestId("bs-note")).toHaveCount(0);
    await page.getByRole("button", { name: "About this example" }).click();
    await expect(page.getByTestId("bs-note")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("bs-note")).toHaveCount(0);
  });
});

test.describe("Begriffsschrift Part II reader", () => {
  test("opens a proposition from the link and walks through its derivation", async ({ page }) => {
    await page.goto("/tools/begriffsschrift#p=5");
    await expect(page.getByTestId("bs-prop-title")).toHaveText("Proposition 5");
    await expect(page.getByRole("tab", { name: "Read", exact: true })).toHaveAttribute("aria-selected", "true");
    const derivation = page.getByTestId("bs-derivation");
    await expect(derivation).toContainText("From (4) and (1)");
    // The full derivation shows first; step back to the start.
    await expect(page.getByTestId("bs-step")).toContainText("Step 4 of 4");
    await expect(page.getByTestId("bs-conclusion")).toBeVisible();
    for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Previous step" }).click();
    await expect(page.getByTestId("bs-step")).toContainText("Step 1 of 4: Start from proposition 4.");
    await expect(page.getByTestId("bs-minor")).toHaveCount(0);
    await page.getByRole("button", { name: "Next step" }).click();
    await page.getByRole("button", { name: "Next step" }).click();
    await expect(page.getByTestId("bs-minor-table")).toContainText("a → b");
    await expect(page.getByTestId("bs-minor-reading")).toHaveText("(a → b) → c → a → b");
    await derivation.getByRole("button", { name: "(4)" }).click();
    await expect(page.getByTestId("bs-prop-title")).toHaveText("Proposition 4");
    expect(page.url()).toMatch(/#p=4$/);
  });

  test("moves between propositions with the keyboard and opens one in the editor", async ({ page }) => {
    // The older #write link still opens the Translate tab.
    await page.goto("/tools/begriffsschrift#write");
    await expect(page.locator('[role="treeitem"][tabindex="0"]')).toHaveCount(1);
    await page.getByRole("tab", { name: "Read", exact: true }).click();
    await expect(page.getByTestId("bs-prop-title")).toHaveText("Proposition 1");
    await expect(page.getByTestId("bs-reader")).toContainText("one of the nine basic judgements");
    // Arrow keys on the tab bar switch tabs, so move focus into the page first.
    await page.getByRole("heading", { name: "Begriffsschrift, Part II" }).click();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("bs-prop-title")).toHaveText("Proposition 2");
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByTestId("bs-prop-title")).toHaveText("Proposition 1");
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("bs-prop-title")).toHaveText("Proposition 2");
    await page.getByRole("button", { name: "Proposition 58, a basic judgement" }).click();
    await expect(page.getByTestId("bs-used-by")).toContainText("(59)");
    await page.getByRole("button", { name: "Open in the editor" }).click();
    await expect(page.getByRole("tab", { name: "Translate" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("bs-tidy")).toHaveText("∀a f(a) → f(c)");
  });
});

test.describe("Begriffsschrift lessons", () => {
  test("opens first, teaches step by step, and opens examples in the editor", async ({ page }) => {
    await page.goto("/tools/begriffsschrift");
    const tabs = page.getByRole("tab");
    await expect(tabs.first()).toHaveAccessibleName("Learn");
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "If–then: the condition stroke" })).toBeVisible();
    // Each diagram carries its modern formula inside its frame.
    const negation = page.locator("#learn-negation");
    await expect(negation.getByTestId("bs-learn-modern").first()).toHaveText(/b → ¬a/);
    // Only a rewritten example spells out its literal reading and what it was rewritten from.
    await expect(negation.getByTestId("bs-learn-literal")).toHaveCount(0);
    await expect(page.locator("#learn-connectives").getByTestId("bs-learn-literal").first()).toHaveText("Literally: ¬a → b");
    // The tab bar fits a phone without scrolling.
    const bar = page.getByRole("tablist");
    expect(
      await bar.evaluate((el) => el.scrollWidth <= el.clientWidth && getComputedStyle(el).overflowY === "visible"),
    ).toBe(true);
    await expect(page.getByRole("heading", { name: "Further reading" })).toBeVisible();
    // The page is server-rendered, so retry the click until React has hydrated it.
    await expect(async () => {
      await page.getByRole("button", { name: "Try b → a in the editor" }).click();
      await expect(page.getByRole("tab", { name: "Translate" })).toHaveAttribute("aria-selected", "true", { timeout: 1000 });
    }).toPass();
    await expect(page).toHaveURL(/#translate$/);
    // Back returns to the lesson.
    await page.goBack();
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("button", { name: "Try b → a in the editor" })).toBeInViewport();
    await page.goForward();
    await expect(page.getByRole("tab", { name: "Translate" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("bs-tidy")).toHaveText("b → a");
  });
});
