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
    const search = paper.getByRole("searchbox", { name: "Search" });
    // Search covers the whole directory, not just this paper's areas.
    await search.fill("history");
    await expect(
      paper.getByTestId("st-suggestions").getByText("Journal of the History of Philosophy"),
    ).toBeVisible();
    // Letters in order anywhere in the name are enough, and the match is highlighted.
    await search.fill("utilit");
    const first = paper.getByTestId("st-suggestions").getByRole("listitem").first();
    await expect(first).toContainText("Utilitas");
    await expect(first.locator("mark").first()).toBeVisible();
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
    await expect(page.getByTestId("st-papers")).toContainText("Ready to send");
    await page.getByRole("link", { name: "Luck and Blame" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Luck and Blame" })).toBeVisible();
  });

  test("edits a paper in place and leaves out journals whose word limits it doesn't fit", async ({ page }) => {
    await addPaper(page, "Goodness and Evil", "Philosophy of religion", "3800");
    const suggestions = page.getByTestId("st-suggestions");
    await page.getByRole("button", { name: /^Show all/ }).click();
    const analysis = suggestions.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Add Analysis to the list" }) });
    await expect(analysis).toContainText("Up to 4,000 words");
    await expect(page.getByTestId("st-paper-details")).not.toContainText("(short)");
    await expect(page.getByText("Only journals that take short papers")).toHaveCount(0);

    await page.getByRole("button", { name: "Edit details" }).click();
    await page.getByLabel("Word count (optional)").fill("9000");
    await page.getByLabel("Abstract (optional)").fill("Against sceptical theism.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByTestId("st-paper-details")).toContainText("9,000 words");
    await expect(page.getByRole("button", { name: "Add Analysis to the list" })).toHaveCount(0);
    await page.getByRole("button", { name: "Show fewer" }).click();
    // The abstract shows in full under the title.
    await expect(page.getByTestId("st-abstract")).toHaveText("Against sceptical theism.");
    await expect(suggestions.getByRole("listitem").first()).toContainText("Faith and Philosophy");

    await page.getByRole("button", { name: "Add Faith and Philosophy to the list" }).click();
    await expect(page.getByRole("form", { name: "Submit" })).toContainText("Next up is Faith and Philosophy.");

    // A removed journal leaves the suggestions and comes back, faded, at the end of the full list.
    const label = await suggestions.getByRole("button", { name: /^Remove / }).first().getAttribute("aria-label");
    const name = (label ?? "").replace(/^Remove (.+) from the suggestions$/, "$1");
    await page.getByRole("button", { name: `Remove ${name} from the suggestions` }).click();
    await expect(suggestions.getByRole("listitem").first()).not.toContainText(name);
    await page.getByRole("button", { name: /^Show all/ }).click();
    const last = suggestions.getByRole("listitem").last();
    await expect(last).toContainText(name);
    await expect(last).toHaveAttribute("data-removed", "true");
    await last.getByRole("button", { name: `Restore ${name} to the suggestions` }).click();
    await expect(last).not.toHaveAttribute("data-removed", "true");

    // An archived paper shows no journal list or suggestions, and is listed separately.
    await page.getByRole("button", { name: "Archive" }).click();
    await expect(page.getByRole("heading", { name: "Suggested journals" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Next up" })).toHaveCount(0);
    await page.getByRole("link", { name: /all papers/ }).click();
    await expect(page.getByTestId("st-archived-papers")).toContainText("Goodness and Evil");
    await page.getByTestId("st-archived-papers").getByRole("link", { name: "Goodness and Evil" }).click();
    await page.getByRole("button", { name: "Unarchive" }).click();
    await expect(page.getByRole("heading", { name: "Next up" })).toBeVisible();
  });

  test("reads the title for figures and periods, and offers the area they point to", async ({ page }) => {
    await addPaper(page, "Helen Knight and Peter Geach on Goodness", "Ethics");
    const paper = page.getByTestId("st-paper");
    const suggestions = paper.getByTestId("st-suggestions");
    const jhap = suggestions.getByRole("listitem").filter({ hasText: "Journal for the History of Analytical Philosophy" });
    await expect(jhap).toBeVisible();
    // Each journal links out: to its checked page when we have one, otherwise to a web search.
    await expect(jhap.getByRole("link", { name: /Search the web for Journal for the History of Analytical Philosophy/ })).toHaveAttribute(
      "target",
      "_blank",
    );
    await paper.getByRole("searchbox", { name: "Search" }).fill("journal of the history of philosophy");
    await expect(
      suggestions.getByRole("link", { name: "Journal of the History of Philosophy website (opens in a new tab)" }),
    ).toHaveAttribute("href", "https://www.press.jhu.edu/journals/journal-history-philosophy");
    await paper.getByRole("searchbox", { name: "Search" }).fill("");
    await expect(suggestions.getByText("Kantian Review")).toHaveCount(0);

    const hint = paper.getByTestId("st-area-hint");
    await expect(hint).toContainText("History of philosophy");
    await hint.getByRole("button", { name: "Add History of philosophy" }).click();
    await expect(hint).toHaveCount(0);
    await expect(paper.getByText("Ethics, History of philosophy").first()).toBeVisible();
    await expect(suggestions.getByText("Kantian Review")).toHaveCount(0);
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

  test("tracks to-dos before the next submission", async ({ page }) => {
    await addPaper(page, "Frege on Assertion", "Language");
    const paper = page.getByTestId("st-paper");
    await paper.getByRole("searchbox", { name: "Search" }).fill("nous");
    await paper.getByRole("button", { name: "Add Noûs to the list" }).click();
    await paper.getByRole("button", { name: "Mark as submitted to Noûs" }).click();
    const current = paper.getByTestId("st-current");
    await current.getByRole("combobox", { name: "Decision" }).selectOption("revise");
    await current.getByRole("button", { name: "Record" }).click();

    // New to-dos come from the latest submission by default.
    const add = paper.getByRole("form", { name: "Add a to-do" });
    await expect(add.getByRole("combobox", { name: "From" })).toHaveValue(/.+/);
    for (const text of ["Answer Referee 2", "Cut section 4", "Fix the citations"]) {
      await add.getByPlaceholder("Add a to-do").fill(text);
      await add.getByPlaceholder("Add a to-do").press("Enter");
    }
    const todos = paper.getByTestId("st-todos").getByRole("listitem");
    await expect(todos).toHaveText([/Answer Referee 2 · from Noûs/, /Cut section 4/, /Fix the citations/]);
    await expect(current.getByTestId("st-open-todos")).toHaveText("3 to-dos still open before you resubmit.");

    // Reorder from the keyboard, tick one off, and edit another in place.
    await paper.getByRole("button", { name: /^Reorder “Fix the citations”/ }).press("Home");
    await expect(todos).toHaveText([/Fix the citations/, /Answer Referee 2/, /Cut section 4/]);
    await paper.getByRole("checkbox", { name: "Done: Cut section 4" }).click();
    await expect(todos).toHaveCount(2);
    await paper.getByRole("button", { name: "Fix the citations", exact: true }).click();
    await paper.getByRole("textbox", { name: "Edit to-do" }).fill("Fix the Nachlass citations");
    await paper.getByRole("textbox", { name: "Edit to-do" }).press("Enter");
    await expect(todos.first()).toContainText("Fix the Nachlass citations");
    await expect(current.getByTestId("st-open-todos")).toHaveText("2 to-dos still open before you resubmit.");

    // Done items are folded away, and survive a reload.
    await page.reload();
    const done = page.getByTestId("st-done-todos");
    await expect(done).toContainText("Done (1)");
    await expect(page.getByRole("checkbox", { name: "Done: Cut section 4" })).toBeHidden();
    await done.getByText("Done (1)").click();
    await expect(page.getByRole("checkbox", { name: "Done: Cut section 4" })).toBeChecked();
    await done.getByRole("button", { name: "Clear done" }).click();
    await expect(done).toHaveCount(0);

    await page.getByRole("link", { name: /all papers/ }).click();
    // To-dos stay on the paper page; the list shows only status.
    await expect(page.getByTestId("st-papers")).not.toContainText("to do");
  });
});
