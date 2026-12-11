import { describe, expect, it } from "vitest";
import { EDITS, type Edit, edit, editsFor, find, freeLetters, freshLetter, replacePart } from "./edits";
import { type Frege, type Profile, preorder } from "./model";
import { parseModern, printReading } from "./modern";
import { presets } from "./presets";
import { lower, raiseTidy } from "./translate";

function tree(input: string, profile: Profile = "1879"): Frege {
  const r = parseModern(input);
  if (!r.ok) throw new Error(r.error.message);
  return lower(r.formula, true, profile).judgement.content;
}

/** The text the page writes back after an edit. */
const text = (n: Frege) => printReading(raiseTidy(n));

function applied(input: string, id: string, kind: Edit, letter?: string) {
  const done = edit(tree(input), id, kind, letter);
  if (!done) throw new Error(`${kind} doesn't apply at ${id}`);
  return { text: text(done.content), select: done.select };
}

describe("structural edits", () => {
  it("negates the selected part", () => {
    expect(applied("b → a", "0.0", "negate").text).toBe("b → ¬a");
    expect(applied("b → a", "0", "negate").text).toBe("¬(b → a)");
  });

  it("removes a negation", () => {
    expect(applied("¬a → b", "0.1", "unnegate").text).toBe("a → b");
  });

  it("generalises over a free letter, which then reads as bound", () => {
    expect(applied("F(a) → G(a)", "0", "generalise").text).toBe("∀a(Fa → Ga)");
    expect(applied("R(a, b)", "0", "generalise", "b").text).toBe("∀b Rab");
    // An unknown letter falls back to the first free one.
    expect(applied("R(a, b)", "0", "generalise", "z").text).toBe("∀a Rab");
  });

  it("adds a condition with a fresh letter and selects it", () => {
    const r = applied("a → b", "0", "condition");
    expect(r.text).toBe("p → a → b");
    expect(r.select).toBe("0.1");
    expect(applied("p → q", "0", "condition").text).toBe("r → p → q");
  });

  it("swaps the subcomponents of nested conditions (proposition 8)", () => {
    expect(applied("d → (b → a)", "0", "swap").text).toBe("b → d → a");
  });

  it("deletes a stroke but keeps what it governs", () => {
    expect(applied("¬a", "0", "delete").text).toBe("a");
    expect(applied("∀x F(x)", "0", "delete").text).toBe("Fx");
    expect(applied("b → a", "0", "delete").text).toBe("a");
  });

  it("deleting a component collapses its condition to the other one", () => {
    const r = applied("c → (b → a)", "0.0.1", "delete");
    expect(r.text).toBe("c → a");
    expect(r.select).toBe("0.0");
    expect(applied("b → a", "0.0", "delete").text).toBe("b");
  });

  it("offers only the edits that make sense", () => {
    const t = tree("¬a → (c → b)");
    expect(editsFor(t, "0")).toEqual(["negate", "generalise", "condition", "swap", "delete"]);
    expect(editsFor(t, "0.1")).toContain("unnegate");
    expect(editsFor(tree("a"), "0")).toEqual(["negate", "generalise", "condition"]);
    expect(editsFor(tree("∀x (x ≡ x)"), "0")).not.toContain("generalise");
    expect(editsFor(t, "9")).toEqual([]);
    expect(edit(tree("a"), "0", "swap")).toBeUndefined();
  });

  it("finds nodes with their parents", () => {
    const t = tree("b → a");
    expect(find(t, "0")?.parent).toBeUndefined();
    expect(find(t, "0.1")?.parent?.id).toBe("0");
    expect(find(t, "0.5")).toBeUndefined();
  });

  it("knows which letters are free and which are fresh", () => {
    expect(freeLetters(tree("∀x R(x, a) → F(b)"))).toEqual(["b", "a", "F", "R"]);
    expect(freshLetter(tree("p → (q → r)"))).toBe("s");
  });

  it("replaces a part with a new content", () => {
    const t = tree("b → a");
    const done = replacePart(t, "0.1", tree("c ∧ d"));
    expect(done && text(done.content)).toBe("c ∧ d → a");
    expect(replacePart(t, "7", tree("c"))).toBeUndefined();
  });

  it("has a label, key and help text for every edit", () => {
    for (const e of Object.values(EDITS)) expect(e.label && e.key && e.help).toBeTruthy();
  });

  // The page writes an edited tree back as text; that text must lower to the same tree.
  it.each(presets.map((p) => [p.id, p.formula, p.profile ?? "1879"] as const))(
    "every edit on %s round-trips through the text box",
    (_, formula, profile) => {
      const root = tree(formula, profile);
      for (const node of preorder(root)) {
        for (const kind of editsFor(root, node.id)) {
          const done = edit(root, node.id, kind) as { content: Frege };
          const again = tree(text(done.content), profile);
          expect(text(again)).toBe(text(done.content));
        }
      }
    },
  );
});
