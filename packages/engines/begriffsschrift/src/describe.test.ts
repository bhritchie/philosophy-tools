import { describe, expect, it } from "vitest";
import { describeJudgement, structure, withFregeLetters } from "./describe";
import { toBegriff, toSvg } from "./export";
import { DEFAULT_PRESET, preset, presets } from "./presets";
import { render } from "./render";

function rendered(input: string, asserted = true) {
  const r = render(input, asserted);
  if (!r.ok) throw new Error(r.error.message);
  return r;
}

describe("spoken readings", () => {
  it.each([
    ["a → (b → a)", "Judgement: if a, then if b, then a."],
    ["(b → a) → (¬a → ¬b)", "Judgement: if (if b, then a), then if not a, then not b."],
    ["¬¬a → a", "Judgement: if not not a, then a."],
    ["c ≡ d → (f(c) → f(d))", "Judgement: if c is identical in content with d, then if f of c, then f of d."],
    ["∀a f(a) → f(c)", "Judgement: if (for every Gothic a, f of Gothic a), then f of c."],
    ["¬∀x Rxy", "Judgement: not (for every Gothic x, R of Gothic x and y)."],
  ])("reads %s as Frege's structure", (input, expected) => {
    expect(describeJudgement(rendered(input).judgement)).toBe(expected);
  });

  it("says when the content is not asserted", () => {
    expect(describeJudgement(rendered("a", false).judgement)).toBe("Content, not asserted: a.");
  });

  it("lists every node with its role and depth, for keyboard navigation", () => {
    expect(structure(rendered("∀a f(a) → ¬f(c)").judgement)).toEqual([
      { id: "0", depth: 1, label: "Condition stroke: if (for every Gothic a, f of Gothic a), then not f of c" },
      { id: "0.0", depth: 2, label: "Supercomponent, negation stroke: not f of c" },
      { id: "0.0.0", depth: 3, label: "Content: f of c" },
      { id: "0.1", depth: 2, label: "Subcomponent, concavity with Gothic a: for every Gothic a, f of Gothic a" },
      { id: "0.1.0", depth: 3, label: "Content: f of Gothic a" },
    ]);
    expect(structure(rendered("a = b").judgement)[0]?.label).toBe("Identity of content: a is identical in content with b");
  });
});

describe("exports", () => {
  it("writes a standalone SVG with a title and description", () => {
    const r = rendered("∀a f(a) → f(c)");
    const svg = toSvg(r.diagram, { title: "Proposition 58", description: r.description, background: "#fff", scale: 2 });
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    expect(svg).toContain("<title>Proposition 58</title>");
    expect(svg).toContain(`<desc>${r.description}</desc>`);
    expect(svg).toContain(`width="${Math.ceil(r.diagram.width * 2)}"`);
    expect(svg).toContain('<rect width="100%" height="100%" fill="#fff"/>');
    expect(svg).toContain("<path ");
    expect(svg).toContain('text-anchor="middle"');
    expect(svg).toContain('font-style="italic"');
    expect(svg).toContain("&quot;Gentium Plus&quot;");
    expect(svg.endsWith("</svg>")).toBe(true);
  });

  it("escapes text in titles", () => {
    expect(toSvg(rendered("a").diagram, { title: "a < b & c" })).toContain("<title>a &lt; b &amp; c</title>");
  });

  it.each([
    ["a → (b → a)", "\\[ \\BGassert \\BGconditional{\\BGterm{a}}{\\BGconditional{\\BGterm{b}}{\\BGterm{a}}} \\]"],
    ["¬a", "\\[ \\BGassert \\BGnot \\BGterm{a} \\]"],
    ["∀a f(a) → f(c)", "\\[ \\BGassert \\BGconditional{\\BGquant{\\mathfrak{a}} \\BGterm{f(\\mathfrak{a})}}{\\BGterm{f(c)}} \\]"],
    ["c ≡ d", "\\[ \\BGassert \\BGterm{(c \\equiv d)} \\]"],
    ["R(a, b)", "\\[ \\BGassert \\BGterm{R(a, b)} \\]"],
  ])("writes %s for the begriff package", (input, expected) => {
    expect(toBegriff(rendered(input).judgement).split("\n").at(-1)).toBe(expected);
  });

  it("notes the packages and the modern formula in comments", () => {
    const tex = toBegriff(rendered("a", false).judgement, "a");
    expect(tex).toBe("% \\usepackage{amssymb}\n% \\usepackage{begriff}\n% a\n\\[ \\BGcontent \\BGterm{a} \\]");
  });
});

describe("presets", () => {
  it("all parse, have unique ids, and include the nine axioms of Part II", () => {
    const ids = presets.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of presets) expect(render(p.formula, true, p.profile).ok, p.id).toBe(true);
    const axioms = presets.filter((p) => p.group.includes("axioms")).map((p) => Number(p.title.replace("Proposition ", "")));
    expect(axioms).toEqual([1, 2, 8, 28, 31, 41, 52, 54, 58]);
  });

  it("finds presets by id", () => {
    expect(preset(DEFAULT_PRESET)?.title).toBe("Proposition 58");
    expect(preset("nope")).toBeUndefined();
  });
});

describe("render", () => {
  it("passes parse errors through", () => {
    expect(render("a →")).toEqual({ ok: false, error: { message: "The formula stops too early.", column: 4 } });
  });
});

describe("withFregeLetters", () => {
  it("writes Gothic letters as letters for the eye", () => {
    expect(withFregeLetters("for every Gothic x, if H of Gothic x, then M of Gothic x")).toBe("for every 𝔵, if H of 𝔵, then M of 𝔵");
  });
  it("writes value-range vowels in Greek", () => {
    expect(withFregeLetters("the value-range of (F of epsilon) over epsilon")).toBe("the value-range of (F of ε) over ε");
  });
});
