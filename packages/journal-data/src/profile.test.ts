import { describe, expect, it } from "vitest";
import { AREA_IDS, PROFILE_SCHEMA, ProfileError, TOPIC_IDS, checkProfile, profilePrompt } from "./profile";

const good = {
  kind: "area",
  areas: [
    { area: "religion", share: 0.7 },
    { area: "ethics", share: 0.1 },
    { area: "religion", share: 0.2 },
  ],
  topics: ["analytic-theology", "analytic-theology"],
  figures: [" Aquinas ", "Aquinas", ""],
  periods: ["medieval"],
  scope: " Philosophy of religion. ",
  confidence: "high",
};

describe("journal profiles", () => {
  it("offer only the engine's areas and topics in the schema", () => {
    expect(PROFILE_SCHEMA.properties.areas.items.properties.area.enum).toEqual(AREA_IDS);
    expect(PROFILE_SCHEMA.properties.topics.items.enum).toEqual(TOPIC_IDS);
    expect(AREA_IDS).toContain("religion");
  });

  it("put the evidence in the prompt", () => {
    const p = profilePrompt({
      name: "Sophia",
      from: "2021-12-18",
      to: "2026-12-18",
      articles: 2,
      topics: [{ topic: "Religion", subfield: "Philosophy", count: 2 }],
      titles: ["God and evil", "Divine hiddenness"],
      abstracts: ["An abstract."],
    });
    expect(p).toContain("Journal: Sophia");
    expect(p).toContain("- Religion [Philosophy]: 2");
    expect(p).toContain("- Divine hiddenness");
    expect(p).toContain("[1] An abstract.");
    expect(p).toContain("religion (Philosophy of religion)");
  });

  it("tidy a good reply", () => {
    expect(checkProfile(good)).toEqual({
      kind: "area",
      areas: [
        { area: "religion", share: 0.7 },
        { area: "ethics", share: 0.1 },
      ],
      topics: ["analytic-theology"],
      figures: ["Aquinas"],
      periods: ["medieval"],
      scope: "Philosophy of religion.",
      confidence: "high",
    });
    expect(checkProfile({ ...good, areas: [{ area: "ethics", share: 3 }] }).areas).toEqual([{ area: "ethics", share: 1 }]);
  });

  it("reject replies outside the schema", () => {
    expect(() => checkProfile(null)).toThrow(ProfileError);
    expect(() => checkProfile({ ...good, kind: "big" })).toThrow("Bad kind");
    expect(() => checkProfile({ ...good, confidence: "sure" })).toThrow("Bad confidence");
    expect(() => checkProfile({ ...good, areas: [{ area: "astrology", share: 1 }] })).toThrow("Bad area");
    expect(() => checkProfile({ ...good, topics: ["astrology"] })).toThrow("Unknown topic");
    expect(() => checkProfile({ ...good, figures: undefined })).toThrow("Missing lists");
    expect(() => checkProfile({ ...good, scope: " " })).toThrow("Missing scope");
  });
});
