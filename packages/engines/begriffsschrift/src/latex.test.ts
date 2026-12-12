import { describe, expect, it } from "vitest";
import { toBegriff, toGrundgesetze } from "./export";
import { fromLatex, looksLikeLatex } from "./latex";
import type { Profile } from "./model";
import { parseModern, printReading } from "./modern";
import { presets } from "./presets";
import { lower, raiseTidy } from "./translate";

function judgement(input: string, asserted = true, profile: Profile = "1879") {
  const r = parseModern(input);
  if (!r.ok) throw new Error(r.error.message);
  return lower(r.formula, asserted, profile).judgement;
}

const tidy = (input: string, profile: Profile = "1879") => printReading(raiseTidy(judgement(input, true, profile).content));

function read(tex: string) {
  const r = fromLatex(tex);
  if (!r.ok) throw new Error(r.message);
  return { ...r, tidy: tidy(r.formula) };
}

describe("reading LaTeX", () => {
  it("recognises begriff and grundgesetze commands", () => {
    expect(looksLikeLatex("\\BGassert \\BGterm{a}")).toBe(true);
    expect(looksLikeLatex("\\GGjudge a")).toBe(true);
    expect(looksLikeLatex("a → b")).toBe(false);
    expect(looksLikeLatex("\\forall x")).toBe(false);
  });

  it("reads a begriff conditional, antecedent first", () => {
    const r = read("\\[ \\BGassert \\BGconditional{\\BGterm{b}}{\\BGterm{a}} \\]");
    expect(r.tidy).toBe("b → a");
    expect(r.asserted).toBe(true);
  });

  it("reads negation and generality as governing the rest of their group", () => {
    expect(read("\\BGcontent \\BGnot \\BGquant{\\mathfrak a} \\BGterm{F(\\mathfrak a)}").tidy).toBe("¬∀a Fa");
    expect(read("\\BGcontent \\BGnot a").asserted).toBe(false);
  });

  it("reads grundgesetze commands", () => {
    expect(read("$\\GGjudge \\GGconditional{\\GGterm{b}}{\\GGneg \\GGterm{a}}$").tidy).toBe("b → ¬a");
    expect(read("\\GGjudge \\GGall{a} \\GGterm{f(a)}").tidy).toBe("∀a f(a)");
  });

  it("ignores comments and spacing commands, and maps symbol commands", () => {
    expect(read("% a comment\n\\BGassert \\BGterm{a \\equiv b} % trailing").tidy).toBe("a = b");
    expect(read("\\BGassert \\BGterm{\\left( a \\wedge b \\right)}").tidy).toBe("a ∧ b");
  });

  it("explains what it can't read", () => {
    for (const bad of ["\\BGassert \\BGterm{a", "\\BGassert \\frobnicate{a}", "\\BGassert \\BGquant{ab} a", "\\"]) {
      const r = fromLatex(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message.length).toBeGreaterThan(5);
    }
  });

  // What the page exports, it can read back.
  it.each(presets.filter((p) => !p.formula.includes("{")).map((p) => [p.id, p.formula, p.profile ?? "1879"] as const))(
    "reads back its own export of %s",
    (_, formula, profile) => {
      for (const asserted of [true, false]) {
        const j = judgement(formula, asserted, profile);
        for (const tex of [toBegriff(j), toGrundgesetze(j)]) {
          const r = fromLatex(tex);
          expect(r.ok).toBe(true);
          if (!r.ok) continue;
          expect(r.asserted).toBe(asserted);
          expect(tidy(r.formula, profile)).toBe(tidy(formula, profile));
        }
      }
    },
  );
});
