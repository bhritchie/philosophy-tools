import { describe, expect, it } from "vitest";
import {
  type Formula,
  type Tree,
  applyIdentity,
  applyRule,
  applyUniversal,
  evaluate,
  examples,
  example,
  finish,
  freshName,
  isCounterexample,
  isFinished,
  isTruthFunctional,
  key,
  namesOf,
  nextStep,
  openLeaves,
  parse,
  print,
  readInterpretation,
  ruleFor,
  startArgument,
  startTree,
  status,
} from "./index";

function f(text: string): Formula {
  const r = parse(text);
  if (!r.ok) throw new Error(`${text}: ${r.error.message}`);
  return r.formula;
}

function tree(premises: string[], conclusion = ""): Tree {
  const r = startArgument(premises, conclusion);
  if (!r.ok) throw new Error(JSON.stringify(r.errors));
  return r.tree;
}

function decide(premises: string[], conclusion = "", limit?: number) {
  return finish(tree(premises, conclusion), limit);
}

describe("parse and print", () => {
  it.each([
    ["P → Q", "P → Q"],
    ["P -> Q", "P → Q"],
    ["P > Q", "P → Q"],
    ["P ⊃ Q", "P → Q"],
    ["~P & Q", "¬P ∧ Q"],
    ["-P", "¬P"],
    ["!(P | Q)", "¬(P ∨ Q)"],
    ["P \\/ Q /\\ R", "P ∨ (Q ∧ R)"],
    ["P <-> Q", "P ↔ Q"],
    ["P ≡ Q", "P ↔ Q"],
    ["P → Q → R", "P → (Q → R)"],
    ["(P → Q) → R", "(P → Q) → R"],
    ["P ∧ Q ∧ R", "(P ∧ Q) ∧ R"],
    ["P ∨ Q → R ↔ S", "((P ∨ Q) → R) ↔ S"],
    ["not P and Q or R", "(¬P ∧ Q) ∨ R"],
    ["∀x(Fx → Gx)", "∀x(Fx → Gx)"],
    ["forall x exists y Rxy", "∀x∃yRxy"],
    ["all x some y R(x, y)", "∀x∃yRxy"],
    ["(x)(Fx ⊃ Gx)", "∀x(Fx → Gx)"],
    ["(∃x)Fx", "∃xFx"],
    ["(exists x) Fx", "∃xFx"],
    ["∀x Fx → Ga", "∀xFx → Ga"],
    ["a = b", "a = b"],
    ["a != b", "a ≠ b"],
    ["¬a = b", "a ≠ b"],
    ["∃x∃y x ≠ y", "∃x∃yx ≠ y"],
    ["Ra1b′", "Ra1b′"],
    ["[P ∨ Q]", "P ∨ Q"],
    ["P · Q", "P ∧ Q"],
  ])("%s", (input, printed) => {
    expect(print(f(input))).toBe(printed);
  });

  it.each([
    ["", "Type a sentence.", 1],
    ["P →", "The sentence ends too soon.", 4],
    ["(P → Q", "This bracket is never closed.", 1],
    ["P → Q)", "This bracket closes nothing.", 6],
    ["P Q", "Expected a connective here, or the end of the sentence.", 3],
    ["Fx", "The variable “x” isn’t bound by a quantifier. Use a name (a to t) instead.", 2],
    ["∀a Fa", "Quantify over a variable u to z, not the name “a”.", 2],
    ["∀ Fx", "Expected a variable (u to z) after the quantifier.", 3],
    ["P # Q", "Unexpected character “#”.", 3],
    ["a", "“a” is a name or variable; a sentence starts with a capital letter, ¬, a quantifier or “(”.", 1],
    ["a = P", "Expected a name (a to t) or a variable (u to z).", 5],
    ["()", "Empty brackets.", 2],
    ["F(a b)", "Expected “)” to close the list of terms.", 5],
    ["Fé", "Use the letters A to Z; “é” isn’t one.", 2],
    [")", "Expected a sentence here.", 1],
  ])("rejects %j", (input, message, column) => {
    const r = parse(input);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toEqual({ message, column });
  });

  it("knows names, truth-functional sentences and keys", () => {
    expect(namesOf(f("Rab ∧ ∃x Rxc ∧ a = d"))).toEqual(["a", "b", "c", "d"]);
    expect(isTruthFunctional(f("P → (Q ∨ ¬R)"))).toBe(true);
    expect(isTruthFunctional(f("P → Fa"))).toBe(false);
    expect(isTruthFunctional(f("∀x Fx"))).toBe(false);
    expect(isTruthFunctional(f("a = a"))).toBe(false);
    expect(key(f("P->Q"))).toBe(key(f("P → Q")));
  });

  it("hands out fresh names in order", () => {
    expect(freshName([])).toBe("a");
    expect(freshName(["a", "b"])).toBe("c");
    expect(freshName("abcdefghijklmnopqrst".split(""))).toBe("a1");
  });
});

describe("starting a tree", () => {
  it("lists the premises and the denial of the conclusion", () => {
    const t = tree(["P → Q", "P"], "Q");
    expect(t.nodes.map((n) => [n.line, print(n.formula), n.origin.kind])).toEqual([
      [1, "P → Q", "premise"],
      [2, "P", "premise"],
      [3, "¬Q", "denial"],
    ]);
  });

  it("reports parse errors by field, and needs something to work on", () => {
    const r = startArgument(["P →", "", "Q"], "(R");
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.map((e) => e.field)).toEqual([0, "conclusion"]);
    const empty = startArgument(["  "], "");
    expect(empty.ok).toBe(false);
  });

  it("closes at once when the given lines clash", () => {
    const t = tree(["P"], "P");
    expect(status(t)).toEqual({ kind: "closed" });
    expect(t.nodes[1]?.closedBy).toEqual([0, 1]);
  });

  it("stops writing lines on a closed path", () => {
    const t = startTree([f("P"), f("¬P"), f("Q")]);
    expect(t.nodes).toHaveLength(2);
  });
});

describe("rules by hand", () => {
  it("branches a conditional and closes one branch", () => {
    const t0 = tree(["P → Q", "P"], "Q");
    expect(ruleFor(t0, 0)).toEqual({ kind: "apply", rule: "→" });
    expect(ruleFor(t0, 1)).toBeUndefined();
    const step = applyRule(t0, 0);
    expect(step?.message).toBe("Line 1 (→): branched.");
    const t1 = step?.tree as Tree;
    expect(t1.nodes[0]?.checked).toBe(true);
    expect(t1.nodes[2]?.children).toEqual([3, 4]);
    expect(print(t1.nodes[3]?.formula as Formula)).toBe("¬P");
    expect(t1.nodes[3]?.closedBy).toEqual([1, 3]);
    expect(t1.nodes[4]?.closedBy).toEqual([2, 4]);
    expect(status(t1)).toEqual({ kind: "closed" });
    expect(ruleFor(t1, 0)).toBeUndefined();
    expect(applyRule(t1, 0)).toBeUndefined();
  });

  it.each([
    ["¬¬P", ["P"]],
    ["P ∧ Q", ["P", "Q"]],
    ["¬(P ∨ Q)", ["¬P", "¬Q"]],
    ["¬(P → Q)", ["P", "¬Q"]],
    ["¬∀x Fx", ["∃x¬Fx"]],
    ["¬∃x Fx", ["∀x¬Fx"]],
  ])("%s stacks", (premise, lines) => {
    const t = applyRule(tree([premise]), 0)?.tree as Tree;
    expect(t.nodes.slice(1).map((n) => print(n.formula))).toEqual(lines);
    expect(t.nodes[0]?.children).toHaveLength(1);
  });

  it.each([
    ["P ∨ Q", [["P"], ["Q"]]],
    ["¬(P ∧ Q)", [["¬P"], ["¬Q"]]],
    ["P → Q", [["¬P"], ["Q"]]],
    ["P ↔ Q", [["P", "Q"], ["¬P", "¬Q"]]],
    ["¬(P ↔ Q)", [["P", "¬Q"], ["¬P", "Q"]]],
  ])("%s branches", (premise, branches) => {
    const t = applyRule(tree([premise]), 0)?.tree as Tree;
    const got = (t.nodes[0]?.children ?? []).map((c) => {
      const out: string[] = [];
      for (let n = t.nodes[c]; n; n = t.nodes[n.children[0] ?? -1]) out.push(print(n.formula));
      return out;
    });
    expect(got).toEqual(branches);
  });

  it("applies a rule on every open path below the line", () => {
    const t0 = tree(["P ∨ Q", "R ∧ S"]);
    const t1 = applyRule(t0, 0)?.tree as Tree;
    const step = applyRule(t1, 1);
    expect(step?.message).toBe("Line 2 (∧): wrote its parts below on 2 open paths.");
    expect(openLeaves(step?.tree as Tree)).toHaveLength(2);
  });

  it("∃ takes a name new to the paths", () => {
    const t = applyRule(tree(["Fa", "∃x Gx"]), 1);
    expect(t?.message).toBe("Line 2 (∃): wrote an instance with the new name b.");
    expect(print(t?.tree.nodes[2]?.formula as Formula)).toBe("Gb");
  });

  it("∃ needs no new name when an instance is already on the path", () => {
    const t = applyRule(tree(["∃x Gx", "Ga"]), 0);
    expect(t?.message).toBe("Line 1 (∃): checked off, since an instance is already on every path through it.");
    expect(t?.tree.nodes).toHaveLength(2);
    expect(decide(["∀x(Fx → ∃x Gx)", "Fa"], "∃x Hx").status.kind).toBe("open");
  });

  it("∀ offers the names on the paths and a new one, and stays unchecked", () => {
    const t0 = tree(["∀x Fx", "Ga", "Hb"]);
    expect(ruleFor(t0, 0)).toEqual({ kind: "all", names: ["a", "b"], fresh: "c" });
    const t1 = applyUniversal(t0, 0, "a")?.tree as Tree;
    expect(print(t1.nodes[3]?.formula as Formula)).toBe("Fa");
    expect(t1.nodes[0]?.checked).toBe(false);
    expect(applyUniversal(t1, 0, "a")).toBeUndefined();
    expect(applyUniversal(t1, 1, "a")).toBeUndefined();
    expect(applyRule(t0, 0)).toBeUndefined();
  });

  it("identity substitutes in atomic lines and closes on a ≠ a", () => {
    const t0 = tree(["a = b", "Fa"], "Fb");
    expect(ruleFor(t0, 0)).toEqual({ kind: "identity" });
    const t1 = applyIdentity(t0, 0);
    expect(t1?.message).toBe("Line 1 (=): substituted identicals in 2 lines.");
    expect(status(t1?.tree as Tree)).toEqual({ kind: "closed" });
    expect(applyIdentity(t0, 1)).toBeUndefined();
    expect(tree(["a ≠ a"]).nodes[0]?.closedBy).toEqual([0, 0]);
    expect(ruleFor(tree(["a = a"]), 0)).toBeUndefined();
  });

  it("does nothing for literals, checked lines or missing lines", () => {
    const t = tree(["P", "¬Q"]);
    expect(ruleFor(t, 0)).toBeUndefined();
    expect(ruleFor(t, 1)).toBeUndefined();
    expect(ruleFor(t, 9)).toBeUndefined();
    expect(applyUniversal(t, 0, "a")).toBeUndefined();
  });
});

describe("the systematic procedure", () => {
  it("finishes an invalid truth-functional argument with a checked counterexample", () => {
    const r = decide(["P → Q", "Q"], "P");
    expect(r.status.kind).toBe("open");
    if (r.status.kind !== "open") return;
    const model = readInterpretation(r.tree, r.status.leaf);
    expect(model).toEqual({ letters: { P: false, Q: true }, domain: [], extensions: [] });
    expect(isCounterexample(r.tree, model)).toBe(true);
  });

  it("reports when the step limit is reached", () => {
    const r = decide(["∀x∃y Lxy"], "∃y∀x Lxy", 40);
    expect(r.stoppedAtLimit).toBe(true);
    expect(r.status.kind).toBe("growing");
    expect(r.tree.steps).toBe(40);
  });

  it("gives an object to each name, and one object to identical names", () => {
    const r = decide(["Fa", "Gb", "c = a", "Rcb"], "a = b");
    expect(r.status.kind).toBe("open");
    if (r.status.kind !== "open") return;
    const model = readInterpretation(r.tree, r.status.leaf);
    expect(model.domain).toEqual([["a", "c"], ["b"]]);
    expect(model.extensions).toEqual([
      { pred: "F", arity: 1, tuples: [[1]] },
      { pred: "G", arity: 1, tuples: [[2]] },
      { pred: "R", arity: 2, tuples: [[1, 2]] },
    ]);
    expect(isCounterexample(r.tree, model)).toBe(true);
  });

  it("instantiates a universal with a new name when a path has none", () => {
    const r = decide(["∀x Fx"], "∃x Gx");
    expect(r.status.kind).toBe("open");
    if (r.status.kind !== "open") return;
    expect(readInterpretation(r.tree, r.status.leaf).domain).toEqual([["a"]]);
  });

  it("returns nothing once finished", () => {
    const r = decide(["P"], "Q");
    expect(nextStep(r.tree)).toBeUndefined();
    expect(isFinished(r.tree, 1)).toBe(true);
    expect(isFinished(decide(["P"], "P").tree, 1)).toBe(false);
  });

  it.each(examples.map((e) => [e.id, e] as const))("example %s comes out as expected", (_, e) => {
    const r = decide(e.premises, e.conclusion, 120);
    const verdict = r.status.kind === "closed" ? "valid" : r.status.kind === "open" ? "invalid" : "endless";
    expect(verdict).toBe(e.expect);
    if (r.status.kind === "open") expect(isCounterexample(r.tree, readInterpretation(r.tree, r.status.leaf))).toBe(true);
  });

  it("looks up examples", () => {
    expect(example("mp")?.title).toBe("Modus ponens");
    expect(example("nope")).toBeUndefined();
  });
});

describe("evaluation", () => {
  const model = {
    letters: { P: true },
    domain: [["a"], ["b"]],
    extensions: [{ pred: "R", arity: 2, tuples: [[1, 2], [2, 2]] }],
  };
  it.each([
    ["P", true],
    ["Q", false],
    ["P ↔ ¬Q", true],
    ["Rab", true],
    ["Rba", false],
    ["∀x Rxb", true],
    ["∃x Rax ∧ ¬∀x Rax", true],
    ["∀x∃y Rxy", true],
    ["∃y∀x Rxy", true],
    ["a = b", false],
    ["∀x(x = a ∨ x = b)", true],
    ["Fa", false],
  ])("%s is %s", (text, value) => {
    expect(evaluate(f(text), model)).toBe(value);
  });
  it("rejects names without objects", () => {
    expect(() => evaluate(f("Rcd"), model)).toThrow("The name c has no object.");
  });
});

/** Random sentences: every verdict must agree with brute-force truth tables, and every counterexample must check. */
describe("agreement with truth tables", () => {
  const letters = ["P", "Q", "R"];
  let seed = 12345;
  const rand = (n: number) => {
    seed = (seed * 1103515245 + 12345) % 2 ** 31;
    return seed % n;
  };
  const gen = (depth: number): string => {
    if (depth === 0 || rand(4) === 0) return letters[rand(3)] as string;
    const op = ["¬", "∧", "∨", "→", "↔"][rand(5)] as string;
    if (op === "¬") return `¬${gen(depth - 1)}`;
    return `(${gen(depth - 1)} ${op} ${gen(depth - 1)})`;
  };
  const valid = (premises: Formula[], conclusion: Formula) => {
    for (let row = 0; row < 8; row++) {
      const m = { letters: { P: !!(row & 1), Q: !!(row & 2), R: !!(row & 4) }, domain: [], extensions: [] };
      if (premises.every((p) => evaluate(p, m)) && !evaluate(conclusion, m)) return false;
    }
    return true;
  };
  it("on 300 random arguments", () => {
    for (let i = 0; i < 300; i++) {
      const premises = [gen(3), gen(2)];
      const conclusion = gen(3);
      const r = decide(premises, conclusion);
      expect(r.status.kind).not.toBe("growing");
      expect(r.status.kind === "closed").toBe(valid(premises.map(f), f(conclusion)));
      if (r.status.kind === "open") expect(isCounterexample(r.tree, readInterpretation(r.tree, r.status.leaf))).toBe(true);
    }
  });
});

describe("monadic and identity counterexamples check", () => {
  it.each([
    [["∃x Fx", "∃x Gx"], "∃x(Fx ∧ Gx)"],
    [["∀x(Fx ∨ Gx)"], "∀x Fx ∨ ∀x Gx"],
    [["∃x Fx", "a ≠ b"], "Fa"],
    [["a = b ∨ a = c", "Fb"], "Fa"],
    [["Rab", "b = c", "c = d"], "Rad ∧ Rba"],
  ])("%j ∴ %s", (premises, conclusion) => {
    const r = decide(premises, conclusion);
    expect(r.status.kind).toBe("open");
    if (r.status.kind === "open") expect(isCounterexample(r.tree, readInterpretation(r.tree, r.status.leaf))).toBe(true);
  });

  it.each([
    [["a = b", "b = c"], "a = c"],
    [["Rab", "a = c", "b = d"], "Rcd"],
    [["∀x x = a", "Fb"], "Fa"],
  ])("%j ∴ %s is valid", (premises, conclusion) => {
    expect(decide(premises, conclusion).status.kind).toBe("closed");
  });
});
