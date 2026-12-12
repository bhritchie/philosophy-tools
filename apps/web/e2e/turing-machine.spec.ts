import { expect, test } from "@playwright/test";

const SD = "DADDCRDAA;DAADDRDAAA;DAAADDCCRDAAAA;DAAAADDRDA;";

test.describe("Turing machine", () => {
  test.beforeEach(async ({ page }) => {
    // Reduced motion: one click is one whole row, with no animation.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/tools/turing-machine");
    // Wait for hydration: the table highlights the rule about to apply.
    await expect(page.locator("tr[data-active]")).toHaveCount(1);
  });

  test("opens on Turing's first example in his notation and computes 0101", async ({ page }) => {
    await expect(page.getByRole("combobox", { name: "Example" })).toHaveValue("turing-first");
    const table = page.getByRole("table", { name: "The machine in Turing’s notation" });
    await expect(table).toContainText("𝔟");
    await expect(table).toContainText("P0, R");
    const step = page.getByRole("button", { name: "Step", exact: true });
    for (let i = 0; i < 8; i++) await step.click();
    await expect(page.getByTestId("tm-steps")).toHaveText("8");
    await expect(page.getByTestId("tm-sequence")).toHaveText("0101");
    await page.getByRole("button", { name: "Step back" }).click();
    await expect(page.getByTestId("tm-steps")).toHaveText("7");
  });

  test("translates to the standard description and description number", async ({ page }) => {
    const target = page.getByRole("combobox", { name: "Translate to" });
    await target.selectOption("sd");
    await expect(page.getByTestId("tm-translation")).toHaveText(SD);
    await target.selectOption("dn");
    await expect(page.getByTestId("tm-translation")).toHaveText("31332531173113353111731113322531111731111335317");
  });

  test("runs a busy beaver preset to its halt", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("bb2");
    await page.getByRole("combobox", { name: "Speed" }).selectOption("max");
    await page.getByRole("button", { name: "Run" }).click();
    await expect(page.getByTestId("tm-status")).toContainText("halted");
    await expect(page.getByTestId("tm-steps")).toHaveText("6");
  });

  test("runs an m-function table on Turing's skeleton tables", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("turing-copy");
    const table = page.getByRole("table", { name: "The machine in Turing’s notation" });
    await expect(table).toContainText("𝔠𝔢(𝔡𝔬𝔫𝔢, x)");
    await expect(table.getByText("Turing’s skeleton tables in use")).toBeVisible();
    await expect(table).toContainText("𝔭𝔢₁(ℭ, β)");
    await page.getByRole("button", { name: "Step", exact: true }).click();
    await page.getByRole("button", { name: "Step", exact: true }).click();
    await expect(page.getByTestId("tm-status")).toContainText("𝔠𝔢(𝔠𝔢(𝔡𝔬𝔫𝔢, x), 𝔡𝔬𝔫𝔢, x)");
    await page.getByRole("combobox", { name: "Speed" }).selectOption("max");
    await page.getByRole("button", { name: "Run" }).click();
    await expect(page.getByTestId("tm-status")).toContainText("𝔡𝔬𝔫𝔢");
    await expect(page.getByTestId("tm-status")).toContainText("halted");
  });

  test("reads a machine back from its description number", async ({ page }) => {
    await page.getByRole("combobox", { name: "Notation" }).selectOption("description");
    const source = page.getByRole("textbox", { name: /^Machine/ });
    await expect(source).toHaveValue(SD);
    await source.fill("31332531173113353111731113322531111731111335317");
    const step = page.getByRole("button", { name: "Step", exact: true });
    for (let i = 0; i < 8; i++) await step.click();
    await expect(page.getByTestId("tm-sequence")).toHaveText("0101");
  });

  test("detects a pasted bbchallenge machine", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.evaluate((text) => navigator.clipboard.writeText(text), "1RB1LB_1LA1RZ");
    const source = page.getByRole("textbox", { name: /^Machine/ });
    await source.focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+v");
    await expect(page.getByRole("combobox", { name: "Notation" })).toHaveValue("bbchallenge");
    await page.getByRole("combobox", { name: "Speed" }).selectOption("max");
    await page.getByRole("button", { name: "Run" }).click();
    await expect(page.getByTestId("tm-status")).toContainText("halted");
    await expect(page.getByTestId("tm-steps")).toHaveText("6");
  });

  test("detects a pasted turingmachine.io machine", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const yaml = "input: '11'\nblank: ' '\nstart state: a\ntable:\n  a:\n    1: R\n    ' ': {write: 1, L: done}\n  done:\n";
    await page.evaluate((text) => navigator.clipboard.writeText(text), yaml);
    const source = page.getByRole("textbox", { name: /^Machine/ });
    await source.focus();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.press("ControlOrMeta+v");
    await expect(page.getByTestId("tm-message")).toContainText("Detected turingmachine.io YAML");
    await expect(page.getByRole("combobox", { name: "Notation" })).toHaveValue("yaml");
    await page.getByRole("combobox", { name: "Speed" }).selectOption("max");
    await page.getByRole("button", { name: "Run" }).click();
    await expect(page.getByTestId("tm-status")).toContainText("halted");
  });

  test("switching notation rewrites the machine, and errors keep the last machine", async ({ page }) => {
    await page.getByRole("combobox", { name: "Notation" }).selectOption("quintuples");
    const source = page.getByRole("textbox", { name: /^Machine/ });
    await expect(source).toHaveValue(/b _ 0 R c/);
    await source.fill("b _ 0 R");
    await expect(page.getByTestId("tm-problems")).toContainText("Line 1: Expected five items");
    await expect(page.getByTestId("tm-problems")).toContainText("last valid machine is still loaded");
  });

  test("a share link reopens the same machine", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "clipboard permissions");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("combobox", { name: "Example" }).selectOption("turing-second");
    await page.getByRole("button", { name: "Copy link" }).click();
    await expect(page.getByTestId("tm-message")).toContainText("Link copied");
    const url = page.url();
    expect(url).toMatch(/#m=/);
    const other = await context.newPage();
    await other.goto(url);
    await expect(other.getByTestId("tm-message")).toContainText("Opened the machine from this link");
    await expect(other.getByRole("textbox", { name: /^Machine/ })).toHaveValue(/Pə, R, Pə, R, P0/);
  });

  test("keyboard: Space steps", async ({ page }) => {
    await page.locator("body").click({ position: { x: 5, y: 5 } });
    await page.keyboard.press("Space");
    await expect(page.getByTestId("tm-steps")).toHaveText("1");
  });

  test("says what happens next and what the last step did", async ({ page }) => {
    await expect(page.getByTestId("tm-next")).toHaveText("In 𝔟, scanning None: print 0, move right, then go to 𝔠.");
    await expect(page.getByTestId("tm-last")).toHaveText("None yet.");
    await page.getByRole("button", { name: "Step", exact: true }).click();
    await expect(page.getByTestId("tm-last")).toHaveText("In 𝔟, scanning None: printed 0, moved right, and went to 𝔠.");
    await expect(page.getByTestId("tm-next")).toHaveText("In 𝔠, scanning None: move right, then go to 𝔢.");
    await expect(page.locator('[data-pos="0"]')).toHaveAttribute("data-written", "true");
    await expect(page.locator("tr[data-last]")).toContainText("P0, R");
    await expect(page.locator("tr[data-active]")).toContainText("𝔠");
  });

  test("steps one operation at a time", async ({ page }) => {
    await page.getByRole("combobox", { name: "Example" }).selectOption("turing-first-compact");
    await page.getByRole("radio", { name: "Operation" }).check();
    const next = page.getByRole("button", { name: "Next operation" });
    await next.click(); // P0: a one-operation row
    await next.click(); // first R of R, R, P1
    await expect(page.getByTestId("tm-next")).toContainText("operation 2 of 3");
    await expect(page.getByTestId("tm-steps")).toHaveText("1");
    await next.click();
    await next.click();
    await expect(page.getByTestId("tm-steps")).toHaveText("2");
    await expect(page.getByTestId("tm-last")).toContainText("printed 1");
  });
});

test("animates a row with several operations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/tools/turing-machine");
  await expect(page.locator("tr[data-active]")).toHaveCount(1);
  await page.getByRole("combobox", { name: "Example" }).selectOption("turing-first-compact");
  const step = page.getByRole("button", { name: "Step", exact: true });
  await step.click();
  await expect(page.getByTestId("tm-steps")).toHaveText("1");
  await step.click();
  await expect(page.getByTestId("tm-next")).toContainText("of 3");
  await expect(page.getByTestId("tm-steps")).toHaveText("2");
  await expect(page.getByTestId("tm-last")).toHaveText("In 𝔟, scanning 0: moved right, moved right, printed 1, and stayed in 𝔟.");
});
