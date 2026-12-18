import { describe, expect, it } from "vitest";
import { JOURNALS } from "./journals";
import { foldText, matchesJournal } from "./search";

const find = (q: string) => JOURNALS.filter((j) => matchesJournal(q, j)).map((j) => j.name);

describe("journal search", () => {
  it("ignores case, accents and punctuation", () => {
    expect(foldText("Philosophy & Public Affairs")).toBe("philosophy public affairs");
    expect(find("nous")).toContain("Noûs");
    expect(find("PHILOSOPHERS IMPRINT")).toEqual(["Philosophers’ Imprint"]);
  });
  it("matches word starts in any order", () => {
    expect(find("hist analyt")).toEqual(["Journal for the History of Analytical Philosophy"]);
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
});
