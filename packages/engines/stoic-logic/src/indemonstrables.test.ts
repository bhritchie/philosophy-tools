import { describe, expect, it } from "vitest";
import { INDEMONSTRABLES, type Formula, and, atom, cond, matchIndemonstrable, not, or, parseArgument } from "./index";

const p = atom("p");
const q = atom("q");
const r = atom("r");

function arg(text: string) {
  const a = parseArgument(text);
  if (!a.ok) throw new Error(a.error.message);
  return a.argument;
}

describe("the five indemonstrables", () => {
  it("each listed example is the indemonstrable it illustrates", () => {
    for (const ind of INDEMONSTRABLES) {
      const a = arg(ind.example.join("\n"));
      expect(matchIndemonstrable(a.premisses, a.conclusion)?.number).toBe(ind.number);
      const mode = arg(ind.mode.replace(/;/g, "\n").replace(/\.$/, ""));
      expect(matchIndemonstrable(mode.premisses, mode.conclusion)?.number).toBe(ind.number);
      const sym = arg(ind.symbols);
      expect(matchIndemonstrable(sym.premisses, sym.conclusion)?.number).toBe(ind.number);
    }
  });

  it.each<[string, Formula[], Formula, number | undefined]>([
    ["first", [cond(p, q), p], q, 1],
    ["first, premisses swapped", [p, cond(p, q)], q, 1],
    ["second", [cond(p, q), not(q)], not(p), 2],
    ["second, negative consequent", [cond(p, not(q)), q], not(p), 2],
    ["second, negative antecedent", [cond(not(p), q), not(q)], p, 2],
    ["second, double negation counts as contradictory", [cond(not(p), q), not(q)], not(not(p)), 2],
    ["third", [not(and(p, q)), p], not(q), 1 + 2],
    ["third, second conjunct", [not(and(p, q)), q], not(p), 3],
    ["third, three conjuncts", [not(and(p, q, r)), p], not(and(q, r)), 3],
    ["fourth", [or(p, q), p], not(q), 4],
    ["fourth, three disjuncts", [or(p, q, r), q], not(r), 4],
    ["fifth", [or(p, q), not(p)], q, 5],
    ["fifth, negative disjunct", [or(not(p), q), p], q, 5],
    ["fifth, three disjuncts", [or(p, q, r), not(q)], or(p, r), 5],
    ["affirming the consequent", [cond(p, q), q], p, undefined],
    ["denying the antecedent", [cond(p, q), not(p)], not(q), undefined],
    ["fourth with the wrong disjunct", [or(p, q), p], not(p), undefined],
    ["fifth with three disjuncts, too much concluded", [or(p, q, r), not(q)], p, undefined],
    ["three premisses", [cond(p, q), p, r], q, undefined],
    ["the third needs a negated conjunction", [and(p, q), p], not(q), undefined],
  ])("%s", (_, premisses, conclusion, number) => {
    expect(matchIndemonstrable(premisses, conclusion)?.number).toBe(number);
  });

  it("marks the leading premiss and extensions", () => {
    expect(matchIndemonstrable([p, cond(p, q)], q)).toEqual({ number: 1, leading: 1, extended: false });
    expect(matchIndemonstrable([not(and(p, q)), q], not(p))).toEqual({ number: 3, leading: 0, extended: true });
    expect(matchIndemonstrable([or(p, q, r), not(q)], or(p, r))).toEqual({ number: 5, leading: 0, extended: true });
  });
});
