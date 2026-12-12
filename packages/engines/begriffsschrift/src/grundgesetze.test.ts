import { describe, expect, it } from "vitest";
import { describeJudgement, structure } from "./describe";
import { toGrundgesetze, toSvg } from "./export";
import { STYLE_1879, STYLE_1893, STYLES, layout } from "./layout";
import { type Frege, VOWELS, breathing, preorder } from "./model";
import { parseModern, printReading } from "./modern";
import { presets } from "./presets";
import { render } from "./render";
import { lower, raiseLiteral, raiseTidy } from "./translate";

function lowered(input: string, profile: "1879" | "1893" = "1893") {
  const r = parseModern(input);
  if (!r.ok) throw new Error(r.error.message);
  return lower(r.formula, true, profile);
}

type Ident = Extract<Frege, { k: "ident" }>;
const ident = (input: string) => lowered(input).judgement.content as Ident;

describe("Grundgesetze (1893)", () => {
  it("parses value-ranges in either set-builder spelling", () => {
    for (const input of ["{x : F(x)} = {x : G(x)}", "{x | Fx} = {x | Gx}"]) expect(parseModern(input).ok).toBe(true);
    const bad = [
      ["{xy : Fx} = a", "one variable"],
      ["{x y : Fx} = a", "“:” or “|”"],
      ["{x Fx} = a", "“:” or “|”"],
      ["{x : Fx} → a", "only stand in an identity"],
    ];
    for (const [input, says] of bad) {
      const r = parseModern(input as string);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.message).toContain(says);
    }
  });

  it("writes identity with = and value-ranges with a Greek vowel", () => {
    const n = ident("{x : F(x)} = {y : G(y)}");
    expect(n.sign).toBe("=");
    expect(n.l.k === "vr" && n.l.vowel).toBe("ε");
    expect(n.r.k === "vr" && n.r.vowel).toBe("α");
  });

  it("uses the vowels in Frege's order", () => {
    expect(VOWELS.slice(0, 3)).toEqual(["ε", "α", "η"]);
    expect(breathing("ε")).toBe("ἐ");
    expect(breathing("α")).toBe("ἀ");
  });

  it("writes “if and only if” as an identity of truth-values", () => {
    const { judgement, rewrites } = lowered("p ↔ q");
    const n = judgement.content as Ident;
    expect(n.k).toBe("ident");
    expect([n.l.k, n.r.k]).toEqual(["truth", "truth"]);
    expect(rewrites.map((r) => r.rule)).toEqual(["iff-truth"]);
    expect(lowered("p ↔ q", "1879").rewrites.map((r) => r.rule)).toContain("iff");
  });

  it("keeps ≡ in 1879 and turns it into = in 1893", () => {
    expect(ident("a ≡ b").sign).toBe("=");
    expect((lowered("a = b", "1879").judgement.content as Ident).sign).toBe("≡");
  });

  it("refuses value-ranges in the 1879 notation, pointing at them", () => {
    const r = render("a = {x : Fx}", true, "1879");
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.error.message).toContain("Grundgesetze");
      expect(r.error.column).toBe(5);
    }
  });

  it("reads value-ranges and truth-values back", () => {
    const j = lowered("{x : F(x)} = {x : G(x)}").judgement;
    expect(printReading(raiseTidy(j.content))).toBe("{x : Fx} = {x : Gx}");
    expect(printReading(raiseLiteral(j.content))).toBe("{x : Fx} = {x : Gx}");
    expect(printReading(raiseTidy(lowered("p ↔ q").judgement.content))).toBe("p ↔ q");
    expect(describeJudgement(j)).toContain("value-range");
    expect(describeJudgement(j)).toContain("is the same as");
    expect(describeJudgement(lowered("a = b", "1879").judgement)).toContain("identical in content");
  });

  it("names the sides of an identity for keyboard users", () => {
    const labels = structure(lowered("{x : F(x)} = {x : G(x)}").judgement).map((i) => i.label);
    expect(labels[0]).toMatch(/^Identity/);
    expect(labels.some((l) => /Left side/.test(l))).toBe(true);
    expect(labels.some((l) => /Right side/.test(l))).toBe(true);
  });

  it("draws lighter strokes than 1879", () => {
    expect(STYLES["1893"]).toBe(STYLE_1893);
    expect(STYLE_1893.stroke).toBeLessThan(STYLE_1879.stroke);
    const j = lowered("a → b").judgement;
    const heavy = Math.max(...layout(j, STYLE_1879).strokes.map((s) => s.width));
    const light = Math.max(...layout(j, STYLE_1893).strokes.map((s) => s.width));
    expect(light).toBeLessThan(heavy);
  });

  it("draws the bodies of value-ranges as diagrams inside the identity", () => {
    const j = lowered("{x : F(x) → G(x)} = {x : ¬H(x)}").judgement;
    const d = layout(j, STYLE_1893);
    const ids = new Set([...d.strokes, ...d.texts].map((p) => p.id));
    for (const node of preorder(j.content)) expect(ids.has(node.id)).toBe(true);
    expect(d.texts.map((t) => t.text).join(" ")).toContain("ἐ");
    expect(Object.keys(d.boxes)).toEqual(expect.arrayContaining(preorder(j.content).map((n) => n.id)));
    expect(toSvg(d)).toContain("<svg");
  });

  it("exports value-ranges for the grundgesetze package", () => {
    const tex = toGrundgesetze(lowered("{x : F(x)} = {x : G(x) → H(x)}").judgement, "{x : Fx} = {x : Gx → Hx}");
    expect(tex).toContain("\\usepackage{grundgesetze}");
    expect(tex).toContain("\\acute{\\varepsilon}");
    expect(tex).toContain("\\GGbracket");
    expect(tex).toContain("% {x : Fx} = {x : Gx → Hx}");
  });

  it.each(presets.filter((p) => p.profile === "1893").map((p) => [p.id, p.formula] as const))(
    "renders the Grundgesetze example %s",
    (_, formula) => {
      const r = render(formula, true, "1893");
      expect(r.ok).toBe(true);
      if (r.ok) expect(r.profile).toBe("1893");
    },
  );
});

describe("printing in Frege's letters", () => {
  it("writes value-ranges with the breathing vowel", () => {
    const r = render("{x : F(x)} = {x : G(x)}", true, "1893");
    if (!r.ok) throw new Error(r.error.message);
    expect(printReading(r.literal, "frege")).toBe("ἐFε = ἀGα");
    expect(printReading(r.tidy)).toBe("{x : Fx} = {x : Gx}");
  });
});

describe("truth-values of sentence letters", () => {
  it("puts a horizontal before each side: (—a) = (—b)", () => {
    const r = render("a ↔ b", true, "1893");
    if (!r.ok) throw new Error(r.error.message);
    const id = r.judgement.content.id;
    const own = r.diagram.strokes.filter((s) => s.id === id);
    // Its own content stroke, then one horizontal inside each pair of brackets.
    expect(own.filter((s) => s.kind === "line")).toHaveLength(3);
    expect(own.filter((s) => s.kind === "path")).toHaveLength(4);
  });
  it("leaves 1879 identity of content between names alone", () => {
    const r = render("c ≡ d");
    if (!r.ok) throw new Error(r.error.message);
    // Only its own content stroke.
    expect(r.diagram.strokes.filter((s) => s.id === r.judgement.content.id)).toHaveLength(1);
  });
});
