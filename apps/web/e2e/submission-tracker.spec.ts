import { type Page, expect, test } from "@playwright/test";

async function addPaper(page: Page, title: string, area?: string, words?: string) {
  await page.goto("/submission-tracker");
  // Wait for hydration: the form only works once React is running.
  await expect(page.getByRole("button", { name: "Add paper" })).toBeVisible();
  await page.waitForFunction(() => document.querySelector("[data-testid=st-notice]") !== null);
  await page.getByLabel("Title").fill(title);
  if (area) await page.getByLabel(area, { exact: true }).check();
  if (words) await page.getByLabel("Word count (optional)").fill(words);
  await page.getByRole("button", { name: "Add paper" }).click();
  // Adding a paper opens its own page.
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page).toHaveURL(/\?paper=/);
}

test.describe("Submission tracker", () => {
  test("adds a paper, builds a list, works down it, and keeps it after a reload", async ({ page }) => {
    await addPaper(page, "Luck and Blame", "Ethics");
    const paper = page.getByTestId("st-paper");

    await paper.getByRole("button", { name: "Add Ethics to the list" }).click();
    await paper.getByRole("button", { name: "Add Noûs to the list" }).click();
    // Search finds a journal by name, ignoring accents.
    await paper.getByRole("searchbox", { name: "Search" }).fill("utilit");
    await expect(paper.getByTestId("st-suggestions").getByRole("listitem")).toHaveCount(1);
    await paper.getByRole("button", { name: "Add Utilitas to the list" }).click();
    await paper.getByRole("searchbox", { name: "Search" }).fill("");

    const queue = paper.getByTestId("st-queue");
    const rows = queue.getByRole("listitem");
    await expect(rows).toHaveCount(3);
    // Drag Noûs to the top by its handle.
    await queue.getByRole("button", { name: /^Reorder Noûs/ }).dragTo(rows.first(), { targetPosition: { x: 40, y: 2 } });
    await expect(rows).toHaveText([/Noûs/, /Ethics/, /Utilitas/]);
    // The handle also works from the keyboard.
    await queue.getByRole("button", { name: /^Reorder Ethics/ }).press("ArrowDown");
    await expect(rows).toHaveText([/Noûs/, /Utilitas/, /Ethics/]);
    await expect(queue.getByRole("button", { name: /^Reorder Ethics/ })).toBeFocused();

    await paper.getByRole("button", { name: "Mark as submitted to Noûs" }).click();
    const current = paper.getByTestId("st-current");
    await expect(current).toContainText("At Noûs");
    await expect(current.getByTestId("st-status")).toHaveText("Under review");

    // A revise and resubmit is shown as the current status, with its history.
    await current.getByRole("combobox", { name: "Decision" }).selectOption("revise");
    await current.getByRole("button", { name: "Record" }).click();
    await expect(current.getByTestId("st-status")).toHaveText("Revise and resubmit");
    await expect(current).toContainText("Your move");
    await expect(current.getByRole("listitem")).toHaveText([/^Submitted/, /^Revise and resubmit/]);
    await current.getByRole("button", { name: "Undo “Revise and resubmit”" }).click();
    await expect(current.getByTestId("st-status")).toHaveText("Under review");

    // Reports and notes stay folded until opened.
    await expect(current.getByLabel("Decision letter and referee reports")).toBeHidden();
    await current.getByText("Reports and notes").click();
    await current.getByLabel("Decision letter and referee reports").fill("Referee 1: premise 2 begs the question.");
    await current.getByRole("combobox", { name: "Decision" }).selectOption("rejected");
    await current.getByRole("button", { name: "Record" }).click();

    const history = paper.getByTestId("st-history");
    await expect(history).toContainText("Noûs");
    await expect(history.getByTestId("st-status")).toHaveText("Rejected");
    await expect(paper.getByRole("button", { name: "Mark as submitted to Utilitas" })).toBeVisible();

    // The paper's page survives a reload, and the list page shows its state.
    await page.reload();
    await page.getByTestId("st-history").getByText("Reports and notes").click();
    await expect(page.getByTestId("st-history").getByRole("textbox").first()).toHaveValue(
      "Referee 1: premise 2 begs the question.",
    );
    await page.getByRole("link", { name: /all papers/ }).click();
    await expect(page.getByTestId("st-papers")).toContainText("Ready for the next journal");
    await page.getByRole("link", { name: "Luck and Blame" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Luck and Blame" })).toBeVisible();
  });

  test("edits a paper in place and puts short-paper journals first for a short paper", async ({ page }) => {
    await addPaper(page, "Goodness and Evil", "Religion", "3800");
    const suggestions = page.getByTestId("st-suggestions");
    await expect(suggestions.getByRole("listitem").first()).toContainText("Analysis");

    await page.getByRole("button", { name: "Edit details" }).click();
    await page.getByLabel("Word count (optional)").fill("9000");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByTestId("st-paper-details")).toContainText("9,000 words");
    await expect(suggestions.getByRole("listitem").first()).toContainText("Faith and Philosophy");

    await page.getByRole("button", { name: "Add Faith and Philosophy to the list" }).click();
    await expect(page.getByRole("form", { name: "Submit" })).toContainText("Next up is Faith and Philosophy.");

    // An archived paper shows no journal list or suggestions.
    await page.getByRole("button", { name: "Archive" }).click();
    await expect(page.getByRole("heading", { name: "Suggested journals" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Next up" })).toHaveCount(0);
    await page.getByRole("button", { name: "Unarchive" }).click();
    await expect(page.getByRole("heading", { name: "Next up" })).toBeVisible();
  });

  test("explains a broken rule instead of failing", async ({ page }) => {
    await addPaper(page, "Untitled worries");
    await page.getByRole("button", { name: "Add Mind to the list" }).click();
    await page.getByRole("button", { name: "Mark as submitted to Mind" }).click();
    const current = page.getByTestId("st-current");
    await current.getByLabel("On", { exact: true }).fill("2000-01-01");
    await current.getByRole("button", { name: "Record" }).click();
    await expect(page.getByTestId("st-notice")).toContainText("can’t be before");
  });
});
