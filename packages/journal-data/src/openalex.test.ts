import { describe, expect, it } from "vitest";
import {
  abstractText,
  normaliseName,
  pickSource,
  shortId,
  sourceSearchUrl,
  summariseWorks,
  worksUrl,
  yearsBefore,
} from "./openalex";

describe("OpenAlex helpers", () => {
  it("build search and works URLs, with an optional contact", () => {
    expect(sourceSearchUrl("Noûs")).toBe("https://api.openalex.org/sources?search=No%C3%BBs&per-page=10");
    expect(sourceSearchUrl("Mind", "a@b.org")).toContain("mailto=a%40b.org");
    const url = new URL(worksUrl("https://openalex.org/S1", "2021-12-18", "*"));
    expect(url.searchParams.get("filter")).toBe(
      "primary_location.source.id:S1,from_publication_date:2021-12-18,type:article",
    );
    expect(url.searchParams.get("cursor")).toBe("*");
    expect(shortId("https://openalex.org/S42")).toBe("S42");
  });

  it("matches journal names exactly, ignoring case, accents, '&' and a leading 'The'", () => {
    expect(normaliseName("The Philosophical Review")).toBe("philosophical review");
    expect(normaliseName("Noûs")).toBe("nous");
    expect(normaliseName("Philosophy & Public Affairs")).toBe(normaliseName("Philosophy and Public Affairs"));
    const results = [
      { id: "S1", display_name: "Philosophical Review of Things", works_count: 999, type: "journal" },
      { id: "S2", display_name: "The Philosophical Review", works_count: 10, type: "book series" },
      { id: "S3", display_name: "Philosophical Review", works_count: 5, type: "journal" },
    ];
    expect(pickSource("The Philosophical Review", results)?.id).toBe("S3");
    expect(pickSource("Mind", results)).toBeNull();
    expect(pickSource("Mind", [])).toBeNull();
  });

  it("rebuilds abstracts from the inverted index", () => {
    expect(abstractText({ good: [1], "is": [2], what: [0], "?": [3] })).toBe("what good is ?");
    expect(abstractText(null)).toBe("");
  });

  it("summarises articles by primary topic, most common first", () => {
    const topic = (id: string, name: string) => ({ id, display_name: name, subfield: { display_name: "Philosophy" } });
    const s = summariseWorks([
      { id: "W1", title: " God  and evil ", primary_topic: topic("T1", "Religion"), abstract_inverted_index: { a: [0] } },
      { id: "W2", title: "Moral facts", primary_topic: topic("T2", "Ethics") },
      { id: "W3", title: "The trolley", primary_topic: topic("T2", "Ethics") },
      { id: "W4", title: null, primary_topic: null, abstract_inverted_index: {} },
    ]);
    expect(s).toEqual({
      articles: 4,
      withTopic: 3,
      withAbstract: 1,
      topics: [
        { topic: "Ethics", subfield: "Philosophy", count: 2 },
        { topic: "Religion", subfield: "Philosophy", count: 1 },
      ],
      titles: ["God and evil", "Moral facts", "The trolley"],
    });
  });

  it("counts back whole years", () => {
    expect(yearsBefore("2026-12-18", 5)).toBe("2021-12-18");
  });
});
