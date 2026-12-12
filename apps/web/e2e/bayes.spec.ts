import { expect, test } from "@playwright/test";

test.describe("Bayes' theorem", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/bayes");
    // Wait for hydration, so controls respond.
    await expect(page.locator("[data-hydrated]")).toHaveCount(1);
  });

  test("opens on the screening test with a posterior of 9.2%", async ({ page }) => {
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveValue("screening");
    await expect(page.getByTestId("bayes-posterior")).toHaveText("9.2%");
    await expect(page.getByTestId("bayes-frequencies")).toContainText("Imagine 10,000 cases");
    await expect(page.getByTestId("bayes-frequencies")).toContainText("in 981 cases");
    await expect(page.getByTestId("bayes-odds")).toContainText("1 : 99");
    await expect(page.getByTestId("bayes-odds")).toContainText("+10 dB");
  });

  test("conditions the square on the evidence and back", async ({ page }) => {
    const square = page.getByTestId("bayes-square");
    await expect(square).toHaveAttribute("data-phase", "sliced");
    await page.getByRole("button", { name: "Condition on evidence 1" }).click();
    await expect(square).toHaveAttribute("data-phase", "conditioned");
    await expect(square).toHaveAttribute("aria-label", /Pat has the disease”, 9\.2% of the width/);
    await page.getByRole("button", { name: "Show the slices again" }).click();
    await expect(square).toHaveAttribute("data-phase", "sliced");
  });

  test("updates as the prior is typed, and flags what isn't a probability", async ({ page }) => {
    const prior = page.getByRole("textbox", { name: "Prior, P(H)" });
    await prior.fill("1/2");
    await expect(page.getByTestId("bayes-posterior")).toHaveText("90.9%");
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveValue("");
    await prior.fill("abc");
    await expect(prior).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("Type a probability such as 5%")).toBeVisible();
    await expect(page.getByTestId("bayes-posterior")).toHaveText("90.9%");
  });

  test("the prior slider works from the keyboard", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "Prior, P(H) slider" });
    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("textbox", { name: "Prior, P(H)" })).toHaveValue("1.1%");
  });

  test("loads the classic presets with their published answers", async ({ page }) => {
    const example = page.getByRole("combobox", { name: "Example" });
    for (const [id, answer] of [
      ["casscells", "2%"],
      ["mammography", "7.8%"],
      ["cab", "41.4%"],
      ["librarian", "16.7%"],
      ["test-again", "50.3%"],
    ]) {
      await example.selectOption(id as string);
      await expect(page.getByTestId("bayes-posterior"), id).toHaveText(answer as string);
    }
    await expect(page.getByTestId("bayes-lesson")).toContainText("only if the two tests’ errors are independent");
  });

  test("reordering evidence changes the steps but not the end", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("coin");
    await expect(page.getByTestId("bayes-posterior")).toHaveText("52.9%");
    await expect(page.getByRole("button", { name: "After 1: 60%" })).toBeVisible();
    await page.getByRole("button", { name: "Move evidence 2 up" }).click();
    await expect(page.getByRole("button", { name: "After 1: 33.3%" })).toBeVisible();
    await expect(page.getByTestId("bayes-posterior")).toHaveText("52.9%");
  });

  test("adds, negates and removes evidence", async ({ page }) => {
    await page.getByRole("button", { name: "Add evidence" }).click();
    await expect(page.getByRole("listitem", { name: "Evidence 2" })).toBeVisible();
    await expect(page.getByTestId("bayes-posterior")).toHaveText("28.8%");
    await page
      .getByRole("listitem", { name: "Evidence 2" })
      .getByRole("combobox", { name: "What you learn" })
      .selectOption("no");
    await expect(page.getByTestId("bayes-posterior")).toHaveText("2.5%");
    await page.getByRole("button", { name: "Remove evidence 2" }).click();
    await expect(page.getByTestId("bayes-posterior")).toHaveText("9.2%");
  });

  test("a copied link reopens the same scenario", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permission");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("combobox", { name: "Example" }).selectOption("cab");
    await page.getByRole("textbox", { name: "Prior, P(H)" }).fill("30%");
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByRole("status")).toHaveText(/link/);
    const url = page.url();
    expect(url).toMatch(/#s=/);
    const other = await context.newPage();
    await other.goto(url);
    await expect(other.locator("[data-hydrated]")).toHaveCount(1);
    await expect(other.getByTestId("bayes-posterior")).toHaveText("63.2%");
    await expect(other.getByRole("status")).toHaveText("Opened the scenario from this link.");
  });

  test("the Learn tab teaches and opens examples", async ({ page }) => {
    await page.getByRole("tab", { name: "Learn" }).click();
    await expect(page.getByRole("heading", { name: "3. Why base rates matter" })).toBeVisible();
    await page.getByRole("button", { name: "Try the 1978 problem" }).click();
    await expect(page.getByRole("tab", { name: "Explore" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByTestId("bayes-posterior")).toHaveText("2%");
  });
});
