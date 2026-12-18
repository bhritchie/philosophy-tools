import { describe, expect, it } from "vitest";
import { JOURNALS } from "./journals";
import { JOURNAL_ACRONYMS, foldText, inOrderMatch, matchesJournal, searchJournals } from "./search";

const find = (q: string) => JOURNALS.filter((j) => matchesJournal(q, j)).map((j) => j.name);

describe("journal search", () => {
  it("ignores case, accents and punctuation", () => {
    expect(foldText("Philosophy & Public Affairs")).toBe("philosophy public affairs");
    expect(find("nous")).toContain("Noûs");
    expect(find("PHILOSOPHERS IMPRINT")).toEqual(["Philosophers’ Imprint"]);
  });
  it("matches word starts in any order", () => {
    expect(find("hist analyt")).toContain("Journal for the History of Analytical Philosophy");
    expect(find("quarterly pacific")).toEqual(["Pacific Philosophical Quarterly"]);
  });
  it("forgives a typo or two in longer words", () => {
    expect(find("phenomenlogical")).toContain("Philosophy and Phenomenological Research");
    expect(find("synthsee")).toEqual(["Synthese"]);
    expect(find("utilitsa")).toEqual(["Utilitas"]);
  });
  it("is strict with short words", () => {
    expect(find("mnd")).toEqual([]);
    expect(find("")).toHaveLength(JOURNALS.length);
  });
  it("finds journals by the acronyms philosophers use", () => {
    expect(find("JHAP")).toEqual(["Journal for the History of Analytical Philosophy"]);
    expect(find("jphil")).toEqual(["The Journal of Philosophy"]);
    expect(find("P&PA")).toContain("Philosophy & Public Affairs");
    expect(find("m&l")).toContain("Mind & Language");
    expect(find("jmp")).toEqual(["Journal of Moral Philosophy", "Journal of Modern Philosophy"]);
    expect(matchesJournal("jhap", { id: "jhap", name: "Mine", custom: true })).toBe(false);
  });
  it("only knows acronyms for journals in the directory", () => {
    const ids = new Set(JOURNALS.map((j) => j.id));
    expect(Object.keys(JOURNAL_ACRONYMS).filter((id) => !ids.has(id))).toEqual([]);
  });
  it("matches letters in order anywhere, with highlights", () => {
    const m = inOrderMatch("hstry", "Journal of the History of Philosophy");
    expect(m?.highlight).toEqual([[15, 16], [17, 19], [20, 22]]);
    expect(inOrderMatch("yrotsih", "History")).toBeNull();
    // Accents and punctuation are skipped but highlights land on the real letters.
    expect(inOrderMatch("nous", "Noûs")?.highlight).toEqual([[0, 4]]);
  });
  it("ranks whole words and word starts above scattered letters", () => {
    const names = searchJournals("history", JOURNALS).map((h) => h.journal.name);
    expect(names.slice(0, 8).every((n) => n.includes("History"))).toBe(true);
    const firstScattered = names.findIndex((n) => !/history/i.test(n));
    expect(firstScattered).toBeGreaterThan(0);
    expect(names.slice(firstScattered).some((n) => /history/i.test(n))).toBe(false);
    expect(searchJournals("jhap", JOURNALS)[0]?.journal.name).toBe("Journal for the History of Analytical Philosophy");
    expect(searchJournals("synthsee", JOURNALS).map((h) => h.journal.name)).toEqual(["Synthese"]);
    expect(searchJournals("  ", JOURNALS)).toHaveLength(JOURNALS.length);
  });
});
