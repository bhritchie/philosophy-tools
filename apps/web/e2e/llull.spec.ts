import { expect, test } from "@playwright/test";

test.describe("Llull's Art", () => {
  test("opens on an illustrated intro that leads into each view", async ({ page }) => {
    await page.goto("/llull");
    await expect(page.getByRole("tab", { name: "Intro" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: /Nine letters stand for nine ideas/ })).toBeVisible();
    await expect(page.getByTestId("llull-reading")).toContainText("Stanford Encyclopedia of Philosophy");
    await page.getByRole("button", { name: "Turn the wheels →" }).click();
    await expect(page.getByRole("tab", { name: "Fourth figure" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("slider", { name: "Middle ring" })).toBeVisible();
  });

  test("shows the alphabet", async ({ page }) => {
    await page.goto("/llull#view=alphabet");
    const table = page.getByTestId("llull-alphabet");
    await expect(table).toContainText("goodness");
    await expect(table).toContainText("inconstancy");
  });

  test("the fourth figure turns with the keyboard and opens a column of the table", async ({ page }) => {
    await page.goto("/llull#view=wheel");
    const middle = page.getByRole("slider", { name: "Middle ring" });
    await expect(middle).toHaveAttribute("aria-valuenow", "0");
    await middle.focus();
    await page.keyboard.press("ArrowRight");
    await expect(middle).toHaveAttribute("aria-valuenow", "1");
    await page.getByRole("button", { name: "Turn the inner ring on" }).click();
    await page.getByRole("button", { name: "Turn the inner ring on" }).click();
    await expect(page.getByRole("radio", { name: "BCD" })).toBeChecked();
    await expect(page.getByTestId("llull-wheel-reading")).toContainText("goodness, greatness and duration");
    await expect(page).toHaveURL(/#view=wheel&middle=1&inner=2&pos=0$/);

    await page.getByRole("button", { name: "Open column BCD in the table" }).click();
    await expect(page.getByRole("tab", { name: "Table" })).toHaveAttribute("aria-selected", "true");
    const chambers = page.getByTestId("llull-chambers").getByRole("button");
    await expect(chambers).toHaveCount(20);
    await expect(chambers.first()).toHaveText("BCD");
    await expect(chambers.last()).toHaveText("TBCD");
    await page.getByRole("button", { name: /^BCTD:/ }).click();
    await expect(page.getByTestId("llull-chamber-reading")).toContainText("goodness and greatness, with contrariety");
  });

  test("the first and third figures read a pair", async ({ page }) => {
    await page.goto("/llull#view=first");
    await page.getByRole("button", { name: "C: greatness" }).click();
    await expect(page.getByTestId("llull-first-reading")).toContainText("Goodness is great, and greatness is good.");

    await page.getByRole("tab", { name: "Third figure" }).click();
    await expect(page.getByRole("gridcell")).toHaveCount(36);
    await page.getByRole("gridcell", { name: /^BK:/ }).click();
    await expect(page.getByTestId("llull-third-reading")).toContainText("whether? and how? and with what?");
  });
});
