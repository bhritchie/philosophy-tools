import { describe, expect, it } from "vitest";
import { plural, pluralPhrase, singular, termKey, withoutArticle } from "./terms";

describe("singular and plural", () => {
  it.each([
    ["men", "man"],
    ["women", "woman"],
    ["people", "person"],
    ["children", "child"],
    ["cities", "city"],
    ["boxes", "box"],
    ["churches", "church"],
    ["dogs", "dog"],
    ["sheep", "sheep"],
    ["glass", "glass"],
    ["virus", "virus"],
    ["thesis", "thesis"],
    ["mortal", "mortal"],
    ["days", "day"],
    ["man", "man"],
  ])("singular(%s) = %s", (word, expected) => {
    expect(singular(word)).toBe(expected);
  });

  it.each([
    ["man", "men"],
    ["city", "cities"],
    ["day", "days"],
    ["box", "boxes"],
    ["Greek", "Greeks"],
    ["philosopher", "philosophers"],
  ])("plural(%s) = %s", (word, expected) => {
    expect(plural(word)).toBe(expected);
  });

  it("phrases change their head word, and relative clauses agree", () => {
    expect(termKey("Wise Men")).toBe("wise man");
    expect(termKey("men who are wise")).toBe("man who is wise");
    expect(termKey("warm-blooded animals")).toBe("warm-blooded animal");
    expect(termKey("S")).toBe("s");
    expect(pluralPhrase("city that is old")).toBe("cities that are old");
    expect(pluralPhrase("S")).toBe("S");
  });

  it("drops articles", () => {
    expect(withoutArticle("a man")).toEqual({ phrase: "man", article: true });
    expect(withoutArticle("an animal")).toEqual({ phrase: "animal", article: true });
    expect(withoutArticle("mortal")).toEqual({ phrase: "mortal", article: false });
  });
});
