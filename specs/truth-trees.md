# Truth trees  (slug: truth-trees)

Drafted by Claude for Brendan's review; decisions marked (review) are open to change.
Proposal: https://claude.ai/artifact/XcHUt9VXBj7NrukwdkDiUz

## Purpose
Students and teachers test arguments by the tree method, in the order of Richard
Jeffrey's *Formal Logic: Its Scope and Limits* (4th ed., ed. Burgess, 2006):
truth-functional logic, generality, multiple generality, identity.

## Scope
In: sentential logic; first-order logic with identity (no function symbols);
rules applied by clicking a line, one systematic step at a time, or to the end;
counterexamples read off finished open paths and checked; share links; Learn tab.
Out (not in this version): function symbols (Jeffrey ch. 6), exercise checking,
finite-model search (Supplement B), export, a formula package shared with the
truth-table toolkit.

## Input and notation
One sentence per premise line, plus an optional conclusion (blank: test the
premises for consistency). Capitals are sentence and predicate letters; a–t are
names, u–z variables, each optionally followed by digits or primes. Atoms are
`Fa`, `Rab` or `R(a, b)`; identity `a = b`, `a ≠ b` (`!=`).
Connectives, tightest first: ¬ (~ - ! not), ∧ (& ^ · and /\), ∨ (| or \/),
→ (-> => > ⊃, right-associative), ↔ (<-> <=> ≡ iff). Quantifiers ∀x, ∃x,
`forall x`, `exists x`, `all x`, `some x`, `(x)`, `(∃x)`; a quantifier binds the
next unary formula. Free variables are an error. Output uses ¬ ∧ ∨ → ↔ ∀ ∃ = ≠.

## Behaviour
- Start: premises, then the denial of the conclusion.
- Stacking rules: ¬¬, ∧, ¬∨, ¬→, ¬∀ (to ∃¬), ¬∃ (to ∀¬). Branching: ∨, ¬∧, →, ↔, ¬↔.
  Each is applied under every open path through the line, which is then checked off.
- ∃: one instance with a name new to the open paths through the line; skipped on a
  path that already has an instance (review).
- ∀: an instance for a chosen name; never checked off.
- Identity: close on t ≠ t; from a = b, copy atomic lines and their denials with one
  name replaced by the other (review: substitution limited to literals).
- Closure: any sentence and its denial on one path.
- Systematic step order: stacking, ∃, a branching line whose every branch closes
  (looking three truth-functional steps ahead), identity, then the older of the
  oldest branching line and the oldest missing ∀ instance (fair).
- Finish: runs until closed, a finished open path, or 150 more steps.
- Interpretation from an open path: letters true iff on the path; one object per
  name, names joined by identity share one; predicates true of exactly the tuples
  in unnegated atomic lines. The engine re-evaluates premises and conclusion.

## Examples (become tests)
| Input | Expected output | Why |
| --- | --- | --- |
| P → Q, P ∴ Q | closed | modus ponens |
| P → Q, Q ∴ P | open: P false, Q true | affirming the consequent |
| ∴ ((P → Q) → P) → P | closed | Peirce's law |
| ∃x(Fx ∧ Gx) ∴ ∀x(Fx → Gx) | open | some to all |
| ∀x∃y Lxy ∴ ∃y∀x Lxy | still growing at the limit | endless tree |
| Fa, a = b ∴ Fb | closed | substitution |
| Fa, Gb ∴ a = b | open, two objects | distinct names |
All examples in the engine's examples.ts are tested, and 300 random sentential
arguments are checked against truth tables.

## Edge cases and errors
Parse errors show the premise number and column. Empty input asks for a sentence.
A tree still growing at the step limit says so and explains why it may not end.

## Saved item
None (deferred). Share links carry premises and conclusion in the fragment.

## Done when
- Engine tests cover every example and edge case
- e2e: load, apply a rule, finish, share, reload; Learn opens an example
- Works on a phone
