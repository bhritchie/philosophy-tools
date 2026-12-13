# Truth tables  (slug: truth-tables)

Drafted by Claude on 2026-12-13 from Brendan's request for a "formula and truth
table toolkit", with decisions made for later review (proposal:
https://claude.ai/artifact/F9wdzokVgqoi2rrdndrY3x). This is the MVP.

## Purpose
Students and philosophers draw the truth table for formulas, sets and arguments
and see what it shows. The engine is shared sentential logic for other tools
(truth trees, natural deduction, Stoic logic).

## Scope
In: parser, printers (modern, classic, Polish), tables in three layouts,
verdicts (tautology, contradiction, contingent; consistency; equivalence;
validity with counterexample rows), Find a formula (canonical DNF and CNF, an
exact shortest DNF, names of the 16 two-place functions), Learn tab, share links.
Out (later stages): exercises, short (reverse) truth tables, expressive
completeness tests, many-valued tables, export.

## Input and notation
Letters: one letter (either case) with optional digits, subscripts or primes.
Connectives: ¬ ~ - ! not; ∧ & · . ^ /\ and; ∨ v | \/ or (v only where a
connective is expected); → ⊃ -> => > implies; ↔ ≡ ⇔ <-> <=> iff; ⊕ ⊻ xor;
↑ ⊼ nand; ↓ ⊽ nor; ⊤ true; ⊥ false. Brackets ( ) [ ] { } must match.
Grouping, tightest first: ¬; ∧; ∨; ⊕ ↑ ↓; → (to the right); ↔. Chained ↔, ↑, ↓
and mixed ⊕/↑/↓ need brackets.
Input: one or more formulas per line (commas split). A last line starting with
∴, /∴, :., therefore or hence is the conclusion; or one line `A, B ⊨ C` (⊢ |= |-).

## Behaviour
Letters sorted alphabetically (lower case first, then number, then primes).
Rows true-first by default, first letter slowest. Table shown to 8 letters;
verdicts to 16 letters; Find a formula to 4 letters.

## Examples (become tests)
| Input | Expected output | Why |
| --- | --- | --- |
| p ∨ ¬p | tautology, 2 of 2 rows | excluded middle |
| p → q, q ∴ p | invalid, row 3 | affirming the consequent |
| ¬(p ∧ q); ¬p ∨ ¬q | equivalent | De Morgan |
| p → q; q → r; p; ¬r | inconsistent | |
| p, ¬p ∴ q | valid | premises never all true |
| column FTTF over p, q | exclusive or; (p ∧ ¬q) ∨ (¬p ∧ q) | |

## Edge cases and errors
Empty input, incomplete formulas, unmatched or mismatched brackets, unknown
symbols, misplaced ∴, two conclusions: a message with line and column; the last
good table stays. More than 16 letters: a message instead of verdicts.

## Saved item
None yet (no accounts). State travels in the URL fragment.

## Done when
- Engine tests cover every example and edge case
- e2e: load, enter an example, see the expected result
- Works on a phone
