import { describe, expect, it } from "vitest";
import { fromMood, shapeOf } from "./moods";
import { letters, parseArgument, parseLetters, parseWords, printArgument, printLetters, printWords } from "./notations";
import { presets } from "./presets";

describe("words", () => {
  it.each([
    ["All men are mortal", "A", "men", "mortal"],
    ["Every man is mortal", "A", "man", "mortal"],
    ["No reptiles are warm-blooded", "E", "reptiles", "warm-blooded"],
    ["Some pets are reptiles", "I", "pets", "reptiles"],
    ["Some cats are not black", "O", "cats", "black"],
    ["Some cats aren’t black", "O", "cats", "black"],
    ["Not all cats are black", "O", "cats", "black"],
    ["Not every cat is black", "O", "cat", "black"],
    ["All men who are wise are happy", "A", "men who are wise", "happy"],
  ])("%s", (text, form, subject, predicate) => {
    expect(parseWords(text)).toMatchObject({ ok: true, proposition: { form, subject, predicate } });
  });

  it("flags All S are not P as ambiguous and offers both readings", () => {
    expect(parseWords("All cats are not black")).toMatchObject({
      ok: false,
      alternatives: ["No cats are black", "Not all cats are black"],
    });
  });

  it("explains other errors", () => {
    expect(parseWords("Socrates is mortal")).toMatchObject({ ok: false, message: expect.stringMatching(/Singular/) });
    expect(parseWords("All men")).toMatchObject({ ok: false, message: expect.stringMatching(/needs “are” or “is”/) });
  });

  it("prints O by profile", () => {
    const arg = { ...fromMood("OAO", 3), labels: { S: "mammals", M: "cats", P: "black" } };
    expect(printWords(arg.premises[0]!, arg, "modern")).toBe("Some cats are not black");
    expect(printWords(arg.premises[0]!, arg, "medieval")).toBe("Not all cats are black");
  });
});

describe("letters", () => {
  it("reads textbook and Aristotle’s orders", () => {
    expect(parseLetters("SaP")).toEqual({ form: "A", subject: "S", predicate: "P" });
    expect(parseLetters("M o P")).toEqual({ form: "O", subject: "M", predicate: "P" });
    expect(parseLetters("Aab")).toEqual({ form: "A", subject: "b", predicate: "a" });
    expect(parseLetters("All")).toBeUndefined();
  });

  it("prints S, M, P or Aristotle’s a, b, c for a syllogism in words", () => {
    const arg = fromMood("AAA", 1, { S: "Greeks", M: "men", P: "mortal" });
    const shape = shapeOf(arg);
    if (!shape.ok) throw new Error();
    const sap = letters(arg, "SaP", shape.shape);
    expect(arg.premises.map((p) => printLetters(p, sap, "SaP"))).toEqual(["MaP", "SaM"]);
    const aab = letters(arg, "Aab", shape.shape);
    expect([...arg.premises, arg.conclusion].map((p) => printLetters(p, aab, "Aab"))).toEqual(["Aab", "Abc", "Aac"]);
  });

  it("uses initials when there is no syllogism", () => {
    const r = parseArgument("All cats are mammals\n∴ All cats are animals\n");
    if (!r.ok) throw new Error();
    expect(letters(r.argument, "SaP")).toEqual({ cat: "C", mammal: "M", animal: "A" });
  });
});

describe("arguments", () => {
  it("matches terms across lines, ignoring case and plural -s", () => {
    const r = parseArgument("All men are mortals\nAll Greeks are men.\nTherefore, all greeks are mortal");
    expect(r).toMatchObject({
      ok: true,
      argument: { labels: { man: "men", mortal: "mortals", greek: "Greeks" } },
    });
    if (r.ok) expect(shapeOf(r.argument)).toMatchObject({ ok: true, shape: { mood: "AAA", figure: 1 } });
  });

  it("reads a one-line argument with a turnstile", () => {
    const r = parseArgument("Aab, Abc ⊢ Aac");
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(r.argument.premises).toHaveLength(2);
    expect(shapeOf(r.argument)).toMatchObject({ ok: true, shape: { mood: "AAA", figure: 1 } });
  });

  it("reports errors by line", () => {
    expect(parseArgument("")).toMatchObject({ ok: false, errors: [{ line: 1 }] });
    expect(parseArgument("All S are P")).toMatchObject({ ok: false, errors: [{ message: expect.stringMatching(/at least one premise/) }] });
    expect(parseArgument("∴ SaP\nMaP")).toMatchObject({ ok: false, errors: [{ line: 1, message: expect.stringMatching(/last/) }] });
    expect(parseArgument("∴ SaP\n∴ MaP")).toMatchObject({ ok: false, errors: [{ line: 2 }] });
    expect(parseArgument("MaP\nfoo\n∴ SaP")).toMatchObject({ ok: false, errors: [{ line: 2 }] });
    expect(parseArgument("All S are not P\n∴ SaP")).toMatchObject({ ok: false, errors: [{ line: 1, alternatives: expect.any(Array) }] });
  });

  it("ignores list numbering", () => {
    expect(parseArgument("1. MaP\n2) SaM\n- ∴ SaP")).toMatchObject({ ok: true });
  });

  it("prints and re-reads every preset in words and both letter styles", () => {
    for (const p of presets) {
      const r = parseArgument(p.text);
      if (!r.ok) throw new Error(p.id);
      for (const how of [{ profile: "modern" as const }, { profile: "medieval" as const }, { letters: "SaP" as const }, { letters: "Aab" as const }]) {
        const again = parseArgument(printArgument(r.argument, how));
        if (!again.ok) throw new Error(`${p.id} ${JSON.stringify(how)}`);
        expect(shapeOf(again.argument)).toEqual(
          shapeOf(r.argument).ok ? expect.objectContaining({ ok: true }) : expect.objectContaining({ ok: false }),
        );
        expect([...again.argument.premises, again.argument.conclusion].map((x) => x.form)).toEqual(
          [...r.argument.premises, r.argument.conclusion].map((x) => x.form),
        );
      }
    }
  });
});

describe("presets", () => {
  it("each parses, and the default exists", async () => {
    const { preset, DEFAULT_PRESET } = await import("./presets");
    expect(preset(DEFAULT_PRESET)?.id).toBe("barbara");
    for (const p of presets) expect(parseArgument(p.text).ok).toBe(true);
  });
});

describe("singular and plural terms", () => {
  it("matches man and men, and prints the plural (Brendan’s Barbara)", () => {
    const r = parseArgument("Every man is mortal\nAll Greeks are men\n∴ All Greeks are mortal");
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(shapeOf(r.argument)).toMatchObject({ ok: true, shape: { mood: "AAA", figure: 1 } });
    expect(printArgument(r.argument, { profile: "nonempty" })).toBe("All men are mortal\nAll Greeks are men\n∴ All Greeks are mortal");
  });

  it("pluralises a term only ever written in the singular, but not adjectives", () => {
    const r = parseArgument("Every philosopher is a person\nSome person is wise\n∴ Some philosopher is wise");
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(printArgument(r.argument, { profile: "nonempty" })).toBe(
      "All philosophers are people\nSome people are wise\n∴ Some philosophers are wise",
    );
  });

  it("matches -ies, -es and relative clauses on the head word", () => {
    const r = parseArgument("All cities that are old are crowded places\nSome city that is old is a port\n∴ Some ports are crowded places");
    if (!r.ok) throw new Error(JSON.stringify(r.errors));
    expect(Object.keys(r.argument.labels).sort()).toEqual(["city that is old", "crowded place", "port"]);
  });
});
