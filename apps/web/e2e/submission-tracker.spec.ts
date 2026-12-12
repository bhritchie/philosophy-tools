import { expect, test } from "@playwright/test";

test.describe("Submission tracker", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/submission-tracker");
    // Wait for hydration: the add-paper form only works once React is running.
    await expect(page.getByRole("button", { name: "Add paper" })).toBeVisible();
    await page.waitForFunction(() => document.querySelector("[data-testid=st-notice]") !== null);
  });

  test("adds a paper, builds a list, works down it, and keeps it after a reload", async ({ page }) => {
    await page.getByLabel("Title").fill("Luck and Blame");
    await page.getByLabel("Ethics", { exact: true }).check();
    await page.getByRole("button", { name: "Add paper" }).click();

    const paper = page.getByTestId("st-paper");
    await expect(paper.getByRole("heading", { level: 2 })).toHaveText("Luck and Blame");

    // Ethics is a tier-1 specialist journal, so it is suggested near the top.
    await paper.getByRole("button", { name: "Add Ethics to the list" }).click();
    await paper.getByRole("button", { name: "Add Noûs to the list" }).click();
    const queue = paper.getByTestId("st-queue");
    await expect(queue.getByRole("listitem")).toHaveCount(2);
    await paper.getByRole("button", { name: "Move Noûs up" }).click();
    await expect(queue.getByRole("listitem").first()).toContainText("Noûs");

    await paper.getByRole("button", { name: "Mark as submitted to Noûs" }).click();
    await expect(paper.getByTestId("st-current")).toContainText("At Noûs");
    await expect(page.getByTestId("st-papers")).toContainText("Under review");

    const current = paper.getByTestId("st-current");
    await current.getByLabel("Decision letter and referee reports").fill("Referee 1: premise 2 begs the question.");
    await current.getByRole("combobox", { name: "Decision" }).selectOption("rejected");
    await current.getByRole("button", { name: "Record" }).click();

    await expect(paper.getByTestId("st-paper-state")).toContainText("Ready for the next journal");
    await expect(paper.getByTestId("st-history")).toContainText("Noûs · Rejected");
    await expect(paper.getByRole("button", { name: "Mark as submitted to Ethics" })).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: "Luck and Blame" }).click();
    await expect(page.getByTestId("st-history").getByRole("textbox").first()).toHaveValue(
      "Referee 1: premise 2 begs the question.",
    );
  });

  test("explains a broken rule instead of failing", async ({ page }) => {
    await page.getByLabel("Title").fill("Untitled worries");
    await page.getByRole("button", { name: "Add paper" }).click();
    await page.getByRole("button", { name: "Add Mind to the list" }).click();
    await page.getByRole("button", { name: "Mark as submitted to Mind" }).click();
    const current = page.getByTestId("st-current");
    await current.getByLabel("On", { exact: true }).fill("2000-01-01");
    await current.getByRole("button", { name: "Record" }).click();
    await expect(page.getByTestId("st-notice")).toContainText("can’t be before");
  });
});
