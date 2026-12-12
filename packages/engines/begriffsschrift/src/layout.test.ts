import { describe, expect, it } from "vitest";
import { JUDGEMENT_ID, STYLE_1879, estimateWidth, layout } from "./layout";
import { type Profile, gothic, latinOf } from "./model";
import { render } from "./render";
import { presets } from "./presets";

function diagram(input: string, asserted = true, profile: Profile = "1879") {
  const r = render(input, asserted, profile);
  if (!r.ok) throw new Error(r.error.message);
  return r.diagram;
}

describe("layout", () => {
  it("draws the judgement stroke only for an asserted content", () => {
    expect(diagram("a").strokes.filter((s) => s.id === JUDGEMENT_ID)).toHaveLength(1);
    expect(diagram("a", false).strokes.filter((s) => s.id === JUDGEMENT_ID)).toHaveLength(0);
  });

  it("puts the supercomponent above the subcomponent, joined by a vertical condition stroke", () => {
    const d = diagram("b → a");
    const a = d.texts.find((t) => t.text === "a");
    const b = d.texts.find((t) => t.text === "b");
    expect(a && b && a.y < b.y).toBe(true);
    const vertical = d.strokes.find((s) => s.kind === "line" && s.id === "0" && s.x1 === s.x2);
    expect(vertical).toBeDefined();
  });

  it("lines up every content in one column", () => {
    for (const p of presets.filter((p) => !p.profile)) {
      const xs = new Set(diagram(p.formula).texts.filter((t) => t.anchor === "start").map((t) => t.x));
      expect(xs.size, p.id).toBe(1);
    }
  });

  it("hangs a negation stroke under the content stroke", () => {
    const d = diagram("¬a");
    const ticks = d.strokes.filter((s) => s.kind === "line" && s.id === "0" && s.x1 === s.x2);
    expect(ticks).toHaveLength(1);
    const t = ticks[0];
    expect(t && t.kind === "line" && t.y2 - t.y1).toBe(STYLE_1879.negationLength);
  });

  it("draws a concavity with its Gothic letter", () => {
    const d = diagram("∀a f(a)");
    expect(d.strokes.some((s) => s.kind === "path" && s.id === "0")).toBe(true);
    const letter = d.texts.find((t) => t.id === "0");
    expect(letter?.text).toBe("𝔞");
    expect(letter?.anchor).toBe("middle");
    expect(d.texts.find((t) => t.id === "0.0")?.text).toBe("f(𝔞)");
  });

  it("writes identity of content in brackets with ≡", () => {
    expect(diagram("c ≡ d").texts.map((t) => t.text)).toEqual(["(c ≡ d)"]);
  });

  it("writes Latin letters for free variables and Gothic for bound ones", () => {
    expect(diagram("∀x Rxy").texts.map((t) => t.text)).toContain("R(𝔵, y)");
  });

  it("keeps everything inside the canvas", () => {
    for (const p of presets) {
      const d = diagram(p.formula, true, p.profile);
      for (const s of d.strokes) {
        if (s.kind !== "line") continue;
        expect(Math.min(s.x1, s.x2, s.y1, s.y2)).toBeGreaterThanOrEqual(0);
        expect(Math.max(s.x1, s.x2)).toBeLessThanOrEqual(d.width);
        expect(Math.max(s.y1, s.y2)).toBeLessThanOrEqual(d.height);
      }
    }
  });

  it("gives every node a box that contains its descendants' boxes", () => {
    const d = diagram("(c → (b → a)) → ((c → b) → (c → a))");
    const inside = (inner: string, outer: string) => {
      const i = d.boxes[inner];
      const o = d.boxes[outer];
      return !!i && !!o && i.x >= o.x && i.y >= o.y && i.x + i.width <= o.x + o.width + 0.01 && i.y + i.height <= o.y + o.height + 0.01;
    };
    expect(inside("0.1.1", "0.1")).toBe(true);
    expect(inside("0.1", "0")).toBe(true);
    expect(d.boxes[JUDGEMENT_ID]).toBeDefined();
  });

  it("grows taller with every condition", () => {
    expect(diagram("a → (b → a)").height).toBeGreaterThan(diagram("b → a").height);
  });

  it("is a pure function of the judgement", () => {
    const r = render("∀x(Fx → Gx)");
    expect(r.ok && layout(r.judgement)).toEqual(r.ok && layout(r.judgement));
  });
});

describe("letters", () => {
  it("maps Latin letters to Fraktur, including the letterlike capitals", () => {
    expect(gothic("abz")).toBe("𝔞𝔟𝔷");
    expect(gothic("FCHIRZ")).toBe("𝔉ℭℌℑℜℨ");
    expect(gothic("x1")).toBe("𝔵1");
    expect([..."𝔞𝔉ℭℜ"].map(latinOf).join("")).toBe("aFCR");
    expect(latinOf("φ")).toBe("φ");
  });

  it("estimates wider text as wider", () => {
    expect(estimateWidth("f(𝔞)", 19)).toBeGreaterThan(estimateWidth("a", 19));
    expect(estimateWidth("a b", 19)).toBeLessThan(estimateWidth("abc", 19));
  });
});
